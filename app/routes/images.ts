import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/images";

export const loader = async ({
  params,
  request,
  context,
}: Route.LoaderArgs) => {
  await requireUser(request.headers);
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
