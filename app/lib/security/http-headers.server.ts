const SENSITIVE_PATH_PREFIXES = [
  "/admin",
  "/api",
  "/auth",
  "/dashboard",
  "/settings",
  "/upload/managed-patient",
] as const;

export function isSensitiveRequestPath(pathname: string) {
  return SENSITIVE_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function buildContentSecurityPolicy(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self' https://generativelanguage.googleapis.com wss://generativelanguage.googleapis.com",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "frame-src 'self' blob:",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

export function applyDocumentSecurityHeaders({
  request,
  headers,
  nonce,
}: {
  request: Request;
  headers: Headers;
  nonce: string;
}) {
  const { pathname } = new URL(request.url);

  headers.set("Content-Security-Policy", buildContentSecurityPolicy(nonce));
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  headers.set("Permissions-Policy", "camera=(self), microphone=(self)");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload",
  );
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");

  if (isSensitiveRequestPath(pathname) || headers.has("Set-Cookie")) {
    headers.set("Cache-Control", "private, no-store, max-age=0");
    headers.set("Pragma", "no-cache");
  }
}
