import type { BindingRegistry } from "@workers/shared/bindings";
import { getBindingRegistry } from "@workers/shared/bindings";
import { createRequestHandler, RouterContextProvider } from "react-router";

declare module "react-router" {
  export interface RouterContextProvider {
    cloudflare: {
      env: Env;
      ctx: ExecutionContext;
      bindings: BindingRegistry;
    };
  }
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  async fetch(request, env, ctx) {
    try {
      const context = new RouterContextProvider();
      return await requestHandler(
        request,
        Object.assign(context, {
          cloudflare: { env, ctx, bindings: getBindingRegistry(env) },
        }),
      );
    } catch (error) {
      console.error(error);
      return new Response("An unexpected error occurred", { status: 500 });
    }
  },
} satisfies ExportedHandler<Env>;
