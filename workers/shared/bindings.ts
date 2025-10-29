import { env as runtimeEnv } from "cloudflare:workers";

export type BindingRegistry = Readonly<{
  kv: KVNamespace;
  db: D1Database;
  r2: R2Bucket;
}>;

const registryCache = new WeakMap<object, BindingRegistry>();

function createRegistry(env: Env): BindingRegistry {
  const registry: BindingRegistry = Object.freeze({
    kv: env.APP_KV,
    db: env.DB,
    r2: env.R2,
  });

  registryCache.set(env as unknown as object, registry);
  return registry;
}

export function getBindingRegistry(env: Env): BindingRegistry {
  const key = env as unknown as object;
  const cached = registryCache.get(key);
  if (cached) {
    return cached;
  }
  return createRegistry(env);
}

export function getRuntimeBindings(): BindingRegistry {
  return getBindingRegistry(runtimeEnv);
}

export function getDatabaseBinding(env: Env = runtimeEnv): D1Database {
  return getBindingRegistry(env).db;
}

export function getKvBinding(env: Env = runtimeEnv): KVNamespace {
  return getBindingRegistry(env).kv;
}

export function getR2Binding(env: Env = runtimeEnv): R2Bucket {
  return getBindingRegistry(env).r2;
}
