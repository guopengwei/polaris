import { matchesDemoOrigin } from "@workers/web/demo-access";
import { privateLaunch, type WebEnv } from "@workers/web/env";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { testUtils } from "better-auth/plugins";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "../database/v2/auth";
import type { Actor } from "./care.server";
import { endSession, viewTag } from "./session.server";
import { sessionChanged, viewCookie } from "./session-view";

export function fixtureAuth(env: WebEnv, origin: string) {
  if (
    !matchesDemoOrigin(new URL(origin), env) ||
    env.CARE_SPACE_MODE !== "fixture" ||
    env.ENVIRONMENT === "production" ||
    !env.V2_SESSION_SECRET
  )
    throw new Error("Fixture required");
  return betterAuth({
    baseURL: origin,
    basePath: "/auth",
    secret: env.V2_SESSION_SECRET,
    advanced: { cookiePrefix: "polaris-care-v2" },
    database: drizzleAdapter(drizzle(env.DB, { schema }), {
      provider: "sqlite",
      schema,
    }),
    session: { expiresIn: 3600, disableSessionRefresh: true },
    plugins: [testUtils()],
    logger: { disabled: true },
  });
}
function privateAuth(env: WebEnv, origin: string) {
  if (
    !privateLaunch(env) ||
    !matchesDemoOrigin(new URL(origin), env) ||
    !env.V2_LIVE_SESSION_SECRET ||
    env.V2_LIVE_SESSION_SECRET.length < 32
  )
    throw new Error("Private sign-in unavailable");
  return betterAuth({
    baseURL: origin,
    basePath: "/auth",
    secret: env.V2_LIVE_SESSION_SECRET,
    database: drizzleAdapter(drizzle(env.DB, { schema }), {
      provider: "sqlite",
      schema,
    }),
    session: { expiresIn: 3600, disableSessionRefresh: true },
    advanced: {
      cookiePrefix: "neopolaris-private",
      useSecureCookies: true,
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      requireEmailVerification: true,
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 10,
      customRules: { "/sign-in/email": { window: 60, max: 5 } },
    },
    logger: { disabled: true },
  });
}

function sessionAuth(env: WebEnv, origin: string) {
  return privateLaunch(env)
    ? privateAuth(env, origin)
    : fixtureAuth(env, origin);
}

// Only the sign-in handler is reachable. Registration and role provisioning
// are operator actions. Never forward request body options or callback URLs.
export async function loginPrivate(
  env: WebEnv,
  request: Request,
  ctx: ExecutionContext,
) {
  const { origin } = new URL(request.url);
  const auth = privateAuth(env, origin);
  const failed = () =>
    new Response(null, {
      status: 303,
      headers: { Location: "/?signin=failed", "Cache-Control": "no-store" },
    });
  const size = Number(request.headers.get("Content-Length"));
  if (
    !(size > 0 && size <= 2048) ||
    !request.headers
      .get("Content-Type")
      ?.startsWith("application/x-www-form-urlencoded")
  )
    return failed();
  const form = await request.formData();
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || email.length > 254 || !password || password.length > 128)
    return failed();
  const headers = new Headers({
    "Content-Type": "application/json",
    Origin: origin,
  });
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) headers.set("CF-Connecting-IP", ip);
  const result = await auth.handler(
    new Request(origin + "/auth/sign-in/email", {
      method: "POST",
      headers,
      body: JSON.stringify({ email, password }),
    }),
  );
  if (!result.ok) return failed();
  const cookies = result.headers.getSetCookie();
  const cookie = cookies.map((c) => c.split(";")[0]).join("; ");
  const active = await auth.api.getSession({
    headers: new Headers({ Cookie: cookie }),
  });
  if (!active?.user.emailVerified) return failed();
  const old = await auth.api.getSession({ headers: request.headers });
  if (old) await retire(env, ctx, { id: old.user.id, session: old.session.id });
  const path = await env.DB.prepare("SELECT id FROM care_cases WHERE patient=?")
    .bind(active.user.id)
    .first<string>("id");
  const out = new Headers({
    "Cache-Control": "private, no-store",
    Location: path ? "/cases/" + encodeURIComponent(path) : "/inbox",
  });
  for (const c of cookies) out.append("Set-Cookie", c);
  out.append(
    "Set-Cookie",
    viewCookie +
      "=" +
      (await viewTag(active.session.id)) +
      "; Secure; Path=/; SameSite=Strict; Max-Age=3600",
  );
  return new Response(null, { status: 303, headers: out });
}

export async function loginFixture(
  env: WebEnv,
  request: Request,
  ctx: ExecutionContext,
) {
  const origin = new URL(request.url).origin;
  const auth = fixtureAuth(env, origin);
  const id = (await request.formData()).get("actor");
  if (
    id !== "mei" &&
    id !== "lin" &&
    id !== "kai" &&
    id !== "ari" &&
    id !== "sam" &&
    id !== "nora" &&
    id !== "uma" &&
    id !== "registrar" &&
    id !== "inspector" &&
    id !== "operator" &&
    id !== "reviewer"
  )
    return new Response(null, { status: 400 });
  const name = id.charAt(0).toUpperCase() + id.slice(1);
  await env.DB.prepare(
    "INSERT INTO user(id,name,email,emailVerified,createdAt,updatedAt) VALUES(?,?,?,1,unixepoch(),unixepoch()) ON CONFLICT(id) DO NOTHING",
  )
    .bind(id, name, `${id}@example.test`)
    .run();
  if (
    await env.DB.prepare("SELECT 1 FROM case_erasure WHERE actor=?")
      .bind(id)
      .first()
  )
    return new Response(null, { status: 403 });
  if (id === "mei" || id === "ari")
    await env.DB.prepare(
      "INSERT INTO care_cases(id,patient) VALUES(?,?) ON CONFLICT DO NOTHING",
    )
      .bind(id, id)
      .run();
  if (id === "operator")
    await env.DB.prepare(
      "INSERT INTO recovery_operators(actor) VALUES('operator') ON CONFLICT DO NOTHING",
    ).run();
  if (id === "inspector")
    await env.DB.prepare(
      "INSERT INTO system_inspectors(actor) VALUES('inspector') ON CONFLICT DO NOTHING",
    ).run();
  if (id === "reviewer")
    await env.DB.prepare(
      "INSERT INTO credential_reviewers VALUES('reviewer') ON CONFLICT DO NOTHING",
    ).run();
  const previous = await auth.api.getSession({ headers: request.headers });
  if (previous)
    await retire(env, ctx, {
      id: previous.user.id,
      session: previous.session.id,
    });
  const { test } = await auth.$context;
  const { cookies, session } = await test.login({ userId: id });
  const cookie = cookies[0];
  if (!cookie) throw new Error("Fixture sign-in failed");
  const location = id === "mei" || id === "ari" ? "/cases/" + id : "/inbox";
  return redirectSession(
    location,
    cookie.name,
    cookie.value,
    await viewTag(session.id),
    env.ENVIRONMENT !== "development",
  );
}

function redirectSession(
  location: string,
  name: string,
  value = "",
  tag = "",
  secure = false,
) {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "private, no-store",
  });
  const options =
    (secure ? "; Secure" : "") +
    "; Path=/; SameSite=Strict; Max-Age=" +
    (value ? 3600 : 0);
  headers.append("Set-Cookie", name + "=" + value + "; HttpOnly" + options);
  headers.append("Set-Cookie", viewCookie + "=" + tag + options);
  return new Response(null, { status: 303, headers });
}

async function retire(env: WebEnv, ctx: ExecutionContext, actor: Actor) {
  await endSession(env.DB, actor);
  // Prompt active rooms to recheck sessions without publishing any hint.
  // Room alarms also recheck disconnected clients and any remaining rooms.
  ctx.waitUntil(recheckRooms(env, actor.id));
}
async function recheckRooms(env: WebEnv, actor: string) {
  const rows = await env.DB.prepare(
    "SELECT DISTINCT case_id FROM care_access WHERE actor=? LIMIT 32",
  )
    .bind(actor)
    .all<{ case_id: string }>();
  await Promise.allSettled(
    rows.results.map(({ case_id }) =>
      env.CARE_CASE_ROOM.getByName(case_id).fetch("https://room/hint", {
        method: "POST",
        body: "null",
      }),
    ),
  );
}
export async function logoutAccount(
  env: WebEnv,
  request: Request,
  ctx: ExecutionContext,
  actor: Actor,
) {
  const { authCookies } = await sessionAuth(env, new URL(request.url).origin)
    .$context;
  await retire(env, ctx, actor);
  return redirectSession(
    sessionChanged,
    authCookies.sessionToken.name,
    "",
    "",
    env.ENVIRONMENT !== "development",
  );
}

export async function requireActor(env: WebEnv, request: Request) {
  const auth = sessionAuth(env, new URL(request.url).origin);
  const result = await auth.api.getSession({ headers: request.headers });
  if (!result?.user.emailVerified) return null;
  return {
    id: result.user.id,
    name: result.user.name,
    session: result.session.id,
  };
}
