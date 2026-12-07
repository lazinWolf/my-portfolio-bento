import { db, Guestbook as GuestbookTable, eq, sql, guestbookConfigured } from "../../lib/db";
import type { APIRoute } from "astro";
import { getSecret } from "astro:env/server";
import { invalidateGuestbook } from "../../lib/guestbook-cache";
import {
  cleanId,
  clientKey,
  enforceRateLimit,
  errorResponse,
  httpErrorResponse,
  jsonResponse,
  readBody,
} from "../../lib/guestbook-validate";

export const POST: APIRoute = async ({ request, cache, clientAddress }) => {
  if (!guestbookConfigured)
    return Response.json({ error: "Guestbook offline" }, { status: 503 });
  try {
    const data = await readBody(request);
    const id = cleanId(data.id);

    enforceRateLimit(
      "reaction",
      await clientKey(
        request,
        () => clientAddress,
        getSecret("GUESTBOOK_ADMIN_SECRET"),
      ),
    );

    const updated = await db
      .update(GuestbookTable)
      .set({
        heartCount: sql`COALESCE(${GuestbookTable.heartCount}, 0) + 1`,
      })
      .where(eq(GuestbookTable.id, id))
      .returning({
        id: GuestbookTable.id,
        heartCount: GuestbookTable.heartCount,
      });

    if (updated.length === 0) return errorResponse("Message not found", 404);
    await invalidateGuestbook(cache);

    return jsonResponse(updated[0]);
  } catch (error) {
    const handled = httpErrorResponse(error);
    if (handled) return handled;
    console.error("Error updating reaction:", error);
    return errorResponse("Failed to react", 500);
  }
};
