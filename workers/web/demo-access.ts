import { timingSafeEqual } from "node:crypto";
import type { WebEnv } from "./env";

type Demo = Pick<
  WebEnv,
  "ENVIRONMENT" | "CARE_SPACE_ORIGIN" | "V2_DEMO_PASSWORD"
>;

export function matchesDemoOrigin(url: URL, env: Demo) {
  if (env.ENVIRONMENT === "development")
    return ["localhost", "127.0.0.1"].includes(url.hostname);
  return (
    ["staging", "production"].includes(env.ENVIRONMENT) &&
    url.protocol === "https:" &&
    url.origin === env.CARE_SPACE_ORIGIN
  );
}

// Demo users can switch into any synthetic profile, including Operator.
// Only authenticated participants may use a hosted demo.
export function checkDemoRequest(request: Request, env: Demo) {
  if (!matchesDemoOrigin(new URL(request.url), env))
    return new Response(null, { status: 404 });
  if (env.ENVIRONMENT === "development") return;
  if (!env.V2_DEMO_PASSWORD) return new Response(null, { status: 503 });
  const encode = new TextEncoder();
  const expected = encode.encode(
    "Basic " + btoa("polaris:" + env.V2_DEMO_PASSWORD),
  );
  const supplied = encode.encode(request.headers.get("Authorization") ?? "");
  if (
    expected.length !== supplied.length ||
    !timingSafeEqual(expected, supplied)
  )
    return new Response(null, {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="Polaris demo"',
        "Cache-Control": "private, no-store",
      },
    });
}
