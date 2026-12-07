import type { APIRoute } from "astro";

export const prerender = false;

const round1 = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n)
    ? Math.round(n * 10) / 10
    : undefined;

// Approximate, country-level-ish location from Netlify's geo context.
// Never returns or stores the city or IP, and never logs anything.
export const GET: APIRoute = ({ locals }) => {
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "private, no-store",
  };
  try {
    const geo = (locals as any)?.netlify?.context?.geo;
    const lat = round1(geo?.latitude);
    const lon = round1(geo?.longitude);
    const code = geo?.country?.code;
    const body: {
      country?: { code: string; name: string };
      lat?: number;
      lon?: number;
    } = {};
    if (typeof code === "string" && code) {
      body.country = { code, name: String(geo?.country?.name ?? code) };
    }
    if (lat !== undefined && lon !== undefined) {
      body.lat = lat;
      body.lon = lon;
    }
    return new Response(JSON.stringify(body), { headers });
  } catch {
    return new Response("{}", { headers });
  }
};
