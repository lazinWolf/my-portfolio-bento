// Shared input validation, spam traps and rate limiting for the guestbook
// API routes. Server-only (uses Web Crypto, available on Netlify edge/Node).

export const LIMITS = {
  name: { min: 1, max: 100 },
  message: { min: 1, max: 1000 },
  website: { max: 200 },
  maxPage: 10_000,
  maxBodyBytes: 8 * 1024,
  // Time trap: submissions faster than this are treated as bots.
  minFillMs: 2000,
} as const;

export class HttpError extends Error {
  status: number;
  headers: Record<string, string>;
  constructor(
    status: number,
    message: string,
    headers: Record<string, string> = {},
  ) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

export const jsonResponse = (
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

export const errorResponse = (
  error: string,
  status: number,
  headers: Record<string, string> = {},
): Response => jsonResponse({ error }, status, headers);

/** Turns a thrown HttpError into a Response; returns null for other errors. */
export const httpErrorResponse = (error: unknown): Response | null =>
  error instanceof HttpError
    ? errorResponse(error.message, error.status, error.headers)
    : null;

/** Parses a JSON or urlencoded/multipart body into a plain object. */
export const readBody = async (
  request: Request,
): Promise<Record<string, unknown>> => {
  const type = (request.headers.get("content-type") ?? "").toLowerCase();
  const isJson = type.includes("application/json");
  const isForm =
    type.includes("application/x-www-form-urlencoded") ||
    type.includes("multipart/form-data");
  if (!isJson && !isForm) throw new HttpError(415, "Unsupported content type");

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > LIMITS.maxBodyBytes)
    throw new HttpError(413, "Body too large");

  try {
    if (isJson) {
      const text = await request.text();
      if (text.length > LIMITS.maxBodyBytes)
        throw new HttpError(413, "Body too large");
      const data: unknown = JSON.parse(text);
      if (data === null || typeof data !== "object" || Array.isArray(data))
        throw new HttpError(400, "Body must be an object");
      return data as Record<string, unknown>;
    }
    const form = await request.formData();
    return Object.fromEntries(
      [...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]),
    );
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "Malformed request body");
  }
};

const hasControlChars = (value: string, allowNewlines: boolean): boolean => {
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    if (c === 10 || c === 13) {
      if (!allowNewlines) return true;
    } else if (c < 32 || c === 127) {
      return true;
    }
  }
  return false;
};

type TextRules = {
  label: string;
  min: number;
  max: number;
  multiline?: boolean;
};

/** Validates a required text field: string, trimmed, length-bounded, clean. */
export const cleanText = (
  value: unknown,
  { label, min, max, multiline = false }: TextRules,
): string => {
  if (typeof value !== "string")
    throw new HttpError(400, `${label} is required`);
  const text = value.trim();
  if (text.length < min) throw new HttpError(400, `${label} is required`);
  if (text.length > max)
    throw new HttpError(400, `${label} must be at most ${max} characters`);
  if (hasControlChars(text, multiline))
    throw new HttpError(400, `${label} contains invalid characters`);
  return text;
};

export const cleanName = (value: unknown): string =>
  cleanText(value, { label: "Name", ...LIMITS.name });

export const cleanMessage = (value: unknown): string =>
  cleanText(value, { label: "Message", ...LIMITS.message, multiline: true });

/** Optional http(s) URL; returns undefined when empty or absent. */
export const cleanWebsite = (value: unknown): string | undefined => {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new HttpError(400, "Invalid website");
  const text = value.trim();
  if (!text) return undefined;
  if (text.length > LIMITS.website.max)
    throw new HttpError(
      400,
      `Website must be at most ${LIMITS.website.max} characters`,
    );
  let ok = false;
  try {
    ok = ["http:", "https:"].includes(new URL(text).protocol);
  } catch {
    ok = false;
  }
  if (!ok || hasControlChars(text, false))
    throw new HttpError(400, "Website must start with http:// or https://");
  return text;
};

/** Positive safe integer id (accepts numeric strings). */
export const cleanId = (value: unknown, label = "id"): number => {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d{1,15}$/.test(value.trim())
        ? Number(value)
        : NaN;
  if (!Number.isSafeInteger(n) || n <= 0)
    throw new HttpError(400, `Invalid ${label}`);
  return n;
};

/** `page` query param: integer clamped to [1, maxPage], default 1. */
export const parsePage = (raw: string | null | undefined): number => {
  const n = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(n)) return 1;
  return Math.min(LIMITS.maxPage, Math.max(1, n));
};

/**
 * Spam traps. `hp` is the hidden honeypot field; `elapsedMs` is the time the
 * form was on screen, measured client-side. True means "silently drop".
 */
export const looksLikeBot = (body: Record<string, unknown>): boolean => {
  if (typeof body.hp === "string" && body.hp.trim() !== "") return true;
  if (body.hp !== undefined && typeof body.hp !== "string") return true;
  const elapsed = body.elapsedMs;
  return typeof elapsed !== "number" || !(elapsed >= LIMITS.minFillMs);
};

// ---- Rate limiting (in-memory sliding window, best effort) ----
// State is per server/edge instance and lost on cold start, so this only
// blunts casual floods; it is not a hard guarantee.

const hits = new Map<string, number[]>();

const sha256Hex = async (text: string): Promise<string> => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

export const clientKey = async (
  request: Request,
  clientAddress?: () => string,
  secret?: string,
): Promise<string> => {
  let ip = request.headers.get("x-nf-client-connection-ip") ?? "";
  if (!ip) {
    try {
      ip = clientAddress?.() ?? "";
    } catch {
      ip = "";
    }
  }
  const salt = secret || "guestbook-rate-limit";
  return sha256Hex(`${salt}:${ip || "unknown"}`);
};

export const RATE_LIMITS = {
  entry: { max: 3, windowMs: 10 * 60_000 },
  reaction: { max: 30, windowMs: 60_000 },
} as const;

/** Records a hit; throws HttpError(429) with Retry-After when over the limit. */
export const enforceRateLimit = (
  bucket: keyof typeof RATE_LIMITS,
  key: string,
): void => {
  const { max, windowMs } = RATE_LIMITS[bucket];
  const now = Date.now();
  const id = `${bucket}:${key}`;
  const recent = (hits.get(id) ?? []).filter((t) => now - t < windowMs);

  if (recent.length >= max) {
    hits.set(id, recent);
    const retryAfter = Math.max(
      1,
      Math.ceil((recent[0] + windowMs - now) / 1000),
    );
    throw new HttpError(429, "Too many requests, please slow down", {
      "Retry-After": String(retryAfter),
    });
  }
  recent.push(now);
  hits.set(id, recent);

  if (hits.size > 5000) {
    for (const [k, times] of hits) {
      if (times.every((t) => now - t >= 10 * 60_000)) hits.delete(k);
    }
  }
};
