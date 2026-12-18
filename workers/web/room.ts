import { DurableObject } from "cloudflare:workers";
import { type Change, type Connection, hintFor } from "~/lib/v2/live.server";
import type { WebEnv } from "./env";

export class CareCaseRoom extends DurableObject<WebEnv> {
  async fetch(request: Request) {
    if (request.method === "POST") {
      await this.check(await request.json<Change | null>());
      return new Response(null, { status: 204 });
    }
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
      return new Response(null, { status: 400 });
    const ref: Connection = JSON.parse(
      request.headers.get("X-Care-Connection") ?? "null",
    );
    if (!ref || (await hintFor(this.env.DB, ref, null)) === "close")
      return new Response(null, { status: 404 });
    const key = crypto.randomUUID();
    const [client, server] = Object.values(new WebSocketPair()) as [
      WebSocket,
      WebSocket,
    ];
    await this.ctx.storage.put(key, ref);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(key);
    if (!(await this.ctx.storage.getAlarm()))
      await this.ctx.storage.setAlarm(Date.now() + 30000);
    return new Response(null, { status: 101, webSocket: client });
  }
  async check(change: Change | null) {
    for (const socket of this.ctx.getWebSockets()) {
      const ref = await this.ctx.storage.get<Connection>(
        socket.deserializeAttachment(),
      );
      try {
        const action = ref ? await hintFor(this.env.DB, ref, change) : "close";
        if (action === "close") {
          const signedIn =
            ref &&
            (await this.env.DB.prepare(
              "SELECT 1 FROM session WHERE id=? AND userId=? AND expiresAt>unixepoch()",
            )
              .bind(ref.actor.session, ref.actor.id)
              .first());
          if (signedIn) socket.close(4003, "Access ended");
          else socket.close(4001, "Session ended");
        }
        if (action === "refresh") socket.send("refresh");
      } catch {
        socket.close(1011, "Reconnect");
      }
    }
  }
  async alarm() {
    await this.check(null);
    if (this.ctx.getWebSockets().length)
      await this.ctx.storage.setAlarm(Date.now() + 30000);
  }
  webSocketMessage(ws: WebSocket) {
    ws.close(1008, "Read only");
  }
  async webSocketClose(ws: WebSocket) {
    await this.ctx.storage.delete(ws.deserializeAttachment());
  }
  async webSocketError(ws: WebSocket) {
    await this.webSocketClose(ws);
  }
}
