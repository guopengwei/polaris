import { requireAuth, requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/images";

export const middleware = [requireAuth];

export const loader = async ({ params, context }: Route.LoaderArgs) => {
  requireUser();
  const key = params["*"];
  if (!key || key.includes("..") || key.startsWith("/") || key === "") {
    return new Response(null, { status: 400 });
  }

  const object = await context.cloudflare.env.R2.get(key);
  if (!object) {
    return new Response(null, { status: 404 });
  }

  const blob = await object.blob();
  return new Response(blob.stream(), {
    headers: {
      "Content-Type":
        object.httpMetadata?.contentType ?? "application/octet-stream",
    },
  });
};
