import {
  db,
  Guestbook as GuestbookTable,
  desc,
  count,
  eq,
  isNull,
  guestbookConfigured,
} from "../../lib/db";
import type { APIRoute } from "astro";
import { invalidateGuestbook } from "../../lib/guestbook-cache";
import { isGuestbookAdmin } from "../../lib/guestbook-auth";
import { ENTRIES_PER_PAGE } from "../../lib/guestbook";
import { SITE } from "../../site-config";
import { getSecret } from "astro:env/server";
import {
  cleanId,
  cleanMessage,
  cleanName,
  cleanWebsite,
  clientKey,
  enforceRateLimit,
  errorResponse,
  httpErrorResponse,
  jsonResponse,
  looksLikeBot,
  parsePage,
  readBody,
} from "../../lib/guestbook-validate";

export const GET: APIRoute = async ({ url }) => {
  if (!guestbookConfigured)
    return Response.json({ error: "Guestbook offline" }, { status: 503 });
  try {
    const page = parsePage(url.searchParams.get("page"));

    const [[{ total }], entries] = await Promise.all([
      db
        .select({ total: count() })
        .from(GuestbookTable)
        .where(isNull(GuestbookTable.parentId)),
      db
        .select()
        .from(GuestbookTable)
        .where(isNull(GuestbookTable.parentId))
        .orderBy(desc(GuestbookTable.createdAt))
        .limit(ENTRIES_PER_PAGE)
        .offset((page - 1) * ENTRIES_PER_PAGE),
    ]);

    return new Response(
      JSON.stringify({
        entries,
        total,
        page,
        totalPages: Math.ceil(total / ENTRIES_PER_PAGE),
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
        },
      },
    );
  } catch (error) {
    console.error("Error fetching guestbook entries:", error);
    return errorResponse("Failed to fetch guestbook entries", 500);
  }
};

export const POST: APIRoute = async ({
  request,
  cache,
  cookies,
  clientAddress,
}) => {
  if (!guestbookConfigured)
    return Response.json({ error: "Guestbook offline" }, { status: 503 });
  try {
    const body = await readBody(request);
    const message = cleanMessage(body.message);

    let author: {
      name: string;
      website: string | undefined;
      parentId?: number;
    };

    if (body.parentId !== undefined && body.parentId !== null) {
      if (!isGuestbookAdmin(cookies)) {
        return errorResponse("Log in to reply", 401);
      }
      const parentId = cleanId(body.parentId, "parentId");
      // Admin-authenticated: no rate limit or time trap, honeypot only.
      if (typeof body.hp === "string" && body.hp.trim() !== "") {
        return jsonResponse(
          fakeEntry(SITE.author.fullName, message, parentId),
          201,
        );
      }

      const [parent] = await db
        .select({ parentId: GuestbookTable.parentId })
        .from(GuestbookTable)
        .where(eq(GuestbookTable.id, parentId))
        .limit(1);

      if (!parent) return errorResponse("Message not found", 404);
      if (parent.parentId !== null) {
        return errorResponse("Replies can't be replied to", 400);
      }

      author = { name: SITE.author.fullName, website: SITE.site.url, parentId };
    } else {
      const name = cleanName(body.name);
      const website = cleanWebsite(body.website);

      enforceRateLimit(
        "entry",
        await clientKey(
          request,
          () => clientAddress,
          getSecret("GUESTBOOK_ADMIN_SECRET"),
        ),
      );

      // Spam trap: look successful, store nothing.
      if (looksLikeBot(body)) {
        return jsonResponse(fakeEntry(name, message, null, website), 201);
      }

      author = { name, website };
    }

    const result = await db
      .insert(GuestbookTable)
      .values({ ...author, message, createdAt: new Date() })
      .returning();
    await invalidateGuestbook(cache);

    return jsonResponse(result[0], 201);
  } catch (error) {
    const handled = httpErrorResponse(error);
    if (handled) return handled;
    console.error("Error creating guestbook entry:", error);
    return errorResponse("Failed to create guestbook entry", 500);
  }
};

const fakeEntry = (
  name: string,
  message: string,
  parentId: number | null,
  website?: string,
) => ({
  id: 0,
  name,
  message,
  website: website ?? null,
  parentId,
  heartCount: 0,
  createdAt: new Date().toISOString(),
});
