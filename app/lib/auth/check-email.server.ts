import { getRuntimeEnv } from "@workers/shared/bindings";
import { createCookie } from "react-router";

function getCheckEmailCookie() {
  const env = getRuntimeEnv();
  if (!env.BETTER_AUTH_SECRET) throw new Error("auth_cookie_secret_missing");
  return createCookie("__polaris_check_email", {
    httpOnly: true,
    maxAge: 15 * 60,
    path: "/auth",
    sameSite: "lax",
    secure:
      (env as Env & { ENVIRONMENT?: string }).ENVIRONMENT !== "development",
    secrets: [env.BETTER_AUTH_SECRET],
  });
}

export async function readCheckEmail(request: Request) {
  const value = await getCheckEmailCookie().parse(
    request.headers.get("cookie"),
  );
  return value && typeof value.email === "string" ? value.email : null;
}

export function serializeCheckEmail(email: string) {
  return getCheckEmailCookie().serialize({ email });
}

export function clearCheckEmail() {
  return getCheckEmailCookie().serialize("", { maxAge: 0 });
}

export function maskEmail(email: string) {
  const [local = "", domain = ""] = email.split("@");
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"•".repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}
