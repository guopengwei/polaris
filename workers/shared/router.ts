import type { WorkerContext } from "./context";

type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS";

export type RouteContext<RuntimeEnv extends Env> = WorkerContext<RuntimeEnv> & {
  readonly params: Record<string, string>;
};

export type RouteHandler<RuntimeEnv extends Env> = (
  context: RouteContext<RuntimeEnv>,
) => Promise<Response>;

type Route<RuntimeEnv extends Env> = {
  readonly method: HttpMethod | "*";
  readonly pattern: RegExp;
  readonly keys: readonly string[];
  readonly handler: RouteHandler<RuntimeEnv>;
};

function normalisePath(path: string): string {
  if (path === "") return "/";
  if (path.length > 1 && path.endsWith("/")) return path.slice(0, -1);
  return path;
}

function escapeSegment(segment: string): string {
  return segment.replace(/([.+?^=!:${}()|[\]/\\])/g, "\\$1");
}

function compilePath(path: string): { pattern: RegExp; keys: string[] } {
  const keys: string[] = [];
  const tokens = normalisePath(path)
    .split(/(:\w+|\*)/g)
    .filter((token) => token.length > 0);

  let builder = "";
  for (const token of tokens) {
    if (token === "*") {
      builder += ".*";
      continue;
    }

    if (token.startsWith(":")) {
      keys.push(token.slice(1));
      builder += "([^/]+)";
      continue;
    }

    builder += escapeSegment(token);
  }

  const pattern = new RegExp(`^${builder}$`);
  return { pattern, keys };
}

export class Router<RuntimeEnv extends Env> {
  readonly #routes: Route<RuntimeEnv>[] = [];

  on(path: string, handler: RouteHandler<RuntimeEnv>): this;
  on(
    method: HttpMethod | "*",
    path: string,
    handler: RouteHandler<RuntimeEnv>,
  ): this;
  on(
    methodOrPath: HttpMethod | "*" | string,
    pathOrHandler: string | RouteHandler<RuntimeEnv>,
    maybeHandler?: RouteHandler<RuntimeEnv>,
  ): this {
    if (typeof pathOrHandler === "function") {
      const method = "*" as const;
      const path = methodOrPath as string;
      this.#addRoute(method, path, pathOrHandler);
      return this;
    }

    const method = methodOrPath as HttpMethod | "*";
    const path = pathOrHandler;
    const handler = maybeHandler as RouteHandler<RuntimeEnv>;
    this.#addRoute(method, path, handler);
    return this;
  }

  get(path: string, handler: RouteHandler<RuntimeEnv>): this {
    return this.on("GET", path, handler);
  }

  post(path: string, handler: RouteHandler<RuntimeEnv>): this {
    return this.on("POST", path, handler);
  }

  put(path: string, handler: RouteHandler<RuntimeEnv>): this {
    return this.on("PUT", path, handler);
  }

  patch(path: string, handler: RouteHandler<RuntimeEnv>): this {
    return this.on("PATCH", path, handler);
  }

  delete(path: string, handler: RouteHandler<RuntimeEnv>): this {
    return this.on("DELETE", path, handler);
  }

  options(path: string, handler: RouteHandler<RuntimeEnv>): this {
    return this.on("OPTIONS", path, handler);
  }

  head(path: string, handler: RouteHandler<RuntimeEnv>): this {
    return this.on("HEAD", path, handler);
  }

  async handle(context: WorkerContext<RuntimeEnv>): Promise<Response> {
    const url = new URL(context.request.url);
    const pathname = normalisePath(url.pathname);
    const method = context.request.method.toUpperCase() as HttpMethod;

    for (const route of this.#routes) {
      if (route.method !== "*" && route.method !== method) {
        continue;
      }

      const match = route.pattern.exec(pathname);
      if (!match) continue;

      const params: Record<string, string> = {};
      if (route.keys.length > 0) {
        route.keys.forEach((key, index) => {
          const value = match[index + 1];
          if (value != null) {
            params[key] = decodeURIComponent(value);
          }
        });
      }

      const enhancedContext = Object.freeze({
        ...context,
        params,
      }) as RouteContext<RuntimeEnv>;

      return route.handler(enhancedContext);
    }

    return Response.json({ code: "not_found" }, { status: 404 });
  }

  #addRoute(
    method: HttpMethod | "*",
    path: string,
    handler: RouteHandler<RuntimeEnv>,
  ) {
    const { pattern, keys } = compilePath(path);
    this.#routes.push({
      method,
      pattern,
      keys,
      handler,
    });
  }
}
