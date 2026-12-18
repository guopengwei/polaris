import { renderToReadableStream } from "react-dom/server";
import { type EntryContext, ServerRouter } from "react-router";
import { NonceProvider } from "../hooks/use-nonce";
import { applyDocumentSecurityHeaders } from "../lib/security/http-headers.server";

export default async function handle(
  request: Request,
  status: number,
  headers: Headers,
  context: EntryContext,
) {
  const nonce = crypto.randomUUID();
  applyDocumentSecurityHeaders({ request, headers, nonce });
  headers.set("Referrer-Policy", "same-origin");
  const body = await renderToReadableStream(
    <NonceProvider value={nonce}>
      <ServerRouter context={context} url={request.url} nonce={nonce} />
    </NonceProvider>,
    { nonce, signal: request.signal },
  );
  headers.set("Content-Type", "text/html; charset=utf-8");
  return new Response(body, { status, headers });
}
