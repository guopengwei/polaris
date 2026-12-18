import type { Actor } from "./care.server";
import { viewField, viewHeader } from "./session-view";

// The page marker is not a credential. Only compare it after Better Auth
// resolves the signed cookie. Never accept a replacement from a shared cookie.
export async function viewTag(session: string) {
  const bytes = new TextEncoder().encode("polaris-care-v2:page:" + session);
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (byte) => byte.toString(16).padStart(2, "0"),
  ).join("");
}
export async function matchesView(request: Request, expected: string) {
  const header = request.headers.get(viewHeader);
  if (header !== null) return header === expected;
  const type = request.headers
    .get("Content-Type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase();
  const size = Number(request.headers.get("Content-Length"));
  // Native forms are small. Uploads and JSON must supply the header, so
  // checking this precondition never buffers a document or consumes its body.
  if (
    type !== "application/x-www-form-urlencoded" ||
    !(size > 0 && size <= 4096)
  )
    return false;
  const markers = (await request.clone().formData()).getAll(viewField);
  return markers.length === 1 && markers[0] === expected;
}
export async function endSession(db: D1Database, actor: Actor) {
  await db
    .prepare("DELETE FROM session WHERE id=? AND userId=?")
    .bind(actor.session, actor.id)
    .run();
}
