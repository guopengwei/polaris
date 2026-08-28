import { drizzle } from "drizzle-orm/d1";
import * as schema from "~/lib/database/schema";
import { runRunAllSnapshotBackfill } from "~/lib/services/run-all-snapshot-backfill.server";

type SnapshotBackfillEnv = {
  DB: D1Database;
  BACKFILL_TOKEN?: string;
  BACKFILL_ADMIN_USER_ID?: string;
};

function unauthorized(): Response {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}

export default {
  async fetch(request: Request, env: SnapshotBackfillEnv): Promise<Response> {
    const expectedToken = env.BACKFILL_TOKEN?.trim();
    if (
      !expectedToken ||
      request.headers.get("authorization") !== `Bearer ${expectedToken}`
    ) {
      return unauthorized();
    }

    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return Response.json({ ok: true });
    }
    if (url.pathname !== "/backfill" || request.method !== "POST") {
      return Response.json({ error: "not_found" }, { status: 404 });
    }

    const write = url.searchParams.get("write") === "true";
    const limit = Number.parseInt(url.searchParams.get("limit") ?? "100", 10);
    const cursor = url.searchParams.get("cursor") ?? undefined;
    const db = drizzle(env.DB, { schema });
    const report = await runRunAllSnapshotBackfill(db, {
      write,
      limit,
      cursor,
      adminUserId: env.BACKFILL_ADMIN_USER_ID,
    });
    return Response.json(report, {
      headers: { "cache-control": "no-store" },
    });
  },
};
