import { eq } from "drizzle-orm";

import { llmCacheEntries } from "~/lib/database/schema";

import { getWorkerDb } from "./database";

type CryptoKeyRegistry = Map<number, CryptoKey>;
type NodeBufferCtor = typeof import("node:buffer").Buffer;

const BASE64_REGEX = /^[A-Za-z0-9+/=]+$/u;

export interface LlmCacheReadResult {
  readonly response: string;
  readonly metadata: Record<string, unknown> | null;
  readonly version: number;
  readonly cacheKey: string;
  readonly expiresAt: Date | null;
}

export interface LlmCacheWriteInput {
  readonly namespace: string;
  readonly fingerprint: string;
  readonly response: string;
  readonly metadata?: Record<string, unknown>;
  readonly ttlSeconds?: number | null;
}

interface CacheEnvelope {
  readonly version: number;
  readonly nonce: string;
  readonly ciphertext: string;
  readonly metadata?: Record<string, unknown>;
}

interface CacheConfig {
  readonly keys: CryptoKeyRegistry;
  readonly activeVersion: number;
  readonly defaultTtlSeconds: number;
}

export class UnknownCacheKeyVersionError extends Error {
  constructor(version: number) {
    super(`No encryption key registered for cache version v${version}`);
    this.name = "UnknownCacheKeyVersionError";
  }
}

export class EncryptedLlmCache {
  private readonly config: CacheConfig;

  private constructor(
    private readonly env: Env,
    config: CacheConfig,
  ) {
    this.config = config;
  }

  static async fromEnv(env: Env): Promise<EncryptedLlmCache> {
    const keysValue = getEnvString(env, "LLM_CACHE_ENCRYPTION_KEYS");
    const activeVersion = parseVersion(
      getEnvString(env, "LLM_CACHE_ACTIVE_KEY_VERSION", "1"),
    );
    const defaultTtlSeconds = Number.parseInt(
      getEnvString(env, "LLM_CACHE_DEFAULT_TTL_SECONDS", "86400"),
      10,
    );
    if (!Number.isFinite(defaultTtlSeconds) || defaultTtlSeconds <= 0) {
      throw new Error(
        "LLM_CACHE_DEFAULT_TTL_SECONDS must be a positive integer",
      );
    }

    const keyPairs = keysValue
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map(parseKeyEntry);

    if (keyPairs.length === 0) {
      throw new Error(
        "LLM_CACHE_ENCRYPTION_KEYS must contain at least one key",
      );
    }

    const cryptoKeys = await importCryptoKeys(keyPairs);
    if (!cryptoKeys.has(activeVersion)) {
      throw new UnknownCacheKeyVersionError(activeVersion);
    }

    const config: CacheConfig = {
      keys: cryptoKeys,
      activeVersion,
      defaultTtlSeconds,
    };

    return new EncryptedLlmCache(env, config);
  }

  async read(
    namespace: string,
    fingerprint: string,
  ): Promise<LlmCacheReadResult | null> {
    const key = buildPrimaryKey(namespace, fingerprint);
    const db = getWorkerDb(this.env);
    const records = await db
      .select()
      .from(llmCacheEntries)
      .where(eq(llmCacheEntries.cacheKey, key))
      .limit(1);

    if (records.length === 0) {
      return null;
    }

    const record = records[0];
    if (!record) {
      return null;
    }
    if (record.expiresAt != null) {
      const expires = new Date(record.expiresAt);
      if (expires.getTime() <= Date.now()) {
        return null;
      }
    }

    const envelope = parseEnvelope(record.payload);
    const cryptoKey = this.config.keys.get(envelope.version);
    if (!cryptoKey) {
      throw new UnknownCacheKeyVersionError(envelope.version);
    }

    const plaintext = await decryptEnvelope(cryptoKey, envelope);

    return {
      cacheKey: key,
      response: plaintext,
      metadata: envelope.metadata ?? null,
      version: envelope.version,
      expiresAt: record.expiresAt ? new Date(record.expiresAt) : null,
    };
  }

  async write(input: LlmCacheWriteInput): Promise<void> {
    const shouldPersistForever = input.ttlSeconds === null;
    const ttlSeconds = shouldPersistForever
      ? null
      : (input.ttlSeconds ?? this.config.defaultTtlSeconds);
    if (
      !shouldPersistForever &&
      (!Number.isFinite(ttlSeconds) || (ttlSeconds ?? 0) <= 0)
    ) {
      throw new Error("Cache TTL must be a positive integer or null");
    }

    const cacheKey = buildPrimaryKey(input.namespace, input.fingerprint);
    const cryptoKey = this.config.keys.get(this.config.activeVersion);
    if (!cryptoKey) {
      throw new UnknownCacheKeyVersionError(this.config.activeVersion);
    }

    const envelope = await encryptEnvelope(
      cryptoKey,
      this.config.activeVersion,
      input.response,
      {
        metadata: input.metadata,
      },
    );

    const now = new Date();
    const expiresAt =
      ttlSeconds == null ? null : new Date(now.getTime() + ttlSeconds * 1000);

    const db = getWorkerDb(this.env);
    await db
      .insert(llmCacheEntries)
      .values({
        cacheKey,
        namespace: input.namespace,
        payload: JSON.stringify(envelope),
        version: envelope.version,
        createdAt: now,
        updatedAt: now,
        expiresAt,
      })
      .onConflictDoUpdate({
        target: [llmCacheEntries.cacheKey],
        set: {
          payload: JSON.stringify(envelope),
          version: envelope.version,
          namespace: input.namespace,
          updatedAt: now,
          expiresAt,
        },
      });
  }
}

export async function hashFingerprint(
  parts: (string | Record<string, unknown>)[],
): Promise<string> {
  const encoder = new TextEncoder();
  const data = parts
    .map((item) =>
      typeof item === "string"
        ? item
        : JSON.stringify(canonicalizeFingerprintValue(item)),
    )
    .map((item) => `${item.length}:${item}`)
    .join("");
  const buffer = encoder.encode(data);
  const digest = await crypto.subtle.digest("SHA-256", toArrayBuffer(buffer));
  return bytesToBase64(new Uint8Array(digest));
}

function canonicalizeFingerprintValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalizeFingerprintValue);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, entry]) => [key, canonicalizeFingerprintValue(entry)]),
    );
  }
  return value;
}

function getEnvString(env: Env, key: string, fallback?: string): string {
  const record = env as unknown as Record<string, unknown>;
  const value = record[key];
  if (value == null) {
    if (fallback !== undefined) {
      return fallback;
    }
    throw new Error(`${key} is required in the worker environment`);
  }
  if (typeof value !== "string") {
    throw new Error(`${key} must be provided as a string`);
  }
  return value.trim();
}

function parseVersion(value: string): number {
  const match = value.match(/^\s*v?(\d+)\s*$/u);
  if (!match) {
    throw new Error(`Invalid key version "${value}"`);
  }
  return Number.parseInt(match[1] ?? "0", 10);
}

function parseKeyEntry(entry: string): { version: number; secret: Uint8Array } {
  const [rawVersion, rawKey] = entry
    .split(":")
    .map((segment) => segment.trim());
  if (!rawVersion || !rawKey) {
    throw new Error(`Invalid key entry "${entry}"`);
  }
  const version = parseVersion(rawVersion);
  if (!BASE64_REGEX.test(rawKey)) {
    throw new Error(`Encryption key for v${version} must be base64 encoded`);
  }
  const secret = base64ToBytes(rawKey);
  if (secret.byteLength !== 32) {
    throw new Error(
      `Encryption key for v${version} must be 32 bytes (256 bits)`,
    );
  }
  return { version, secret };
}

async function importCryptoKeys(
  entries: { version: number; secret: Uint8Array }[],
): Promise<CryptoKeyRegistry> {
  const registry: CryptoKeyRegistry = new Map();
  for (const entry of entries) {
    const key = await crypto.subtle.importKey(
      "raw",
      toArrayBuffer(entry.secret),
      "AES-GCM",
      false,
      ["encrypt", "decrypt"],
    );
    registry.set(entry.version, key);
  }
  return registry;
}

function buildPrimaryKey(namespace: string, fingerprint: string): string {
  return `${namespace}:${fingerprint}`;
}

function parseEnvelope(payload: string): CacheEnvelope {
  let envelope: CacheEnvelope;
  try {
    envelope = JSON.parse(payload) as CacheEnvelope;
  } catch (error) {
    throw new Error(
      `Failed to parse LLM cache payload: ${(error as Error).message}`,
    );
  }

  if (typeof envelope.version !== "number") {
    throw new Error("Cached payload missing version number");
  }
  if (typeof envelope.nonce !== "string" || !envelope.nonce) {
    throw new Error("Cached payload missing nonce");
  }
  if (typeof envelope.ciphertext !== "string" || !envelope.ciphertext) {
    throw new Error("Cached payload missing ciphertext");
  }
  return envelope;
}

async function encryptEnvelope(
  key: CryptoKey,
  version: number,
  plaintext: string,
  options: { metadata?: Record<string, unknown> },
): Promise<CacheEnvelope> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toArrayBuffer(nonce) },
    key,
    toArrayBuffer(data),
  );
  const cipherBytes = new Uint8Array(ciphertext);
  return {
    version,
    nonce: bytesToBase64(nonce),
    ciphertext: bytesToBase64(cipherBytes),
    metadata: options.metadata,
  };
}

async function decryptEnvelope(
  key: CryptoKey,
  envelope: CacheEnvelope,
): Promise<string> {
  const nonce = base64ToBytes(envelope.nonce);
  const cipherBytes = base64ToBytes(envelope.ciphertext);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(nonce) },
    key,
    toArrayBuffer(cipherBytes),
  );
  const decoder = new TextDecoder();
  return decoder.decode(plaintext);
}

function bytesToBase64(bytes: Uint8Array): string {
  const bufferCtor = (globalThis as { Buffer?: NodeBufferCtor }).Buffer;
  if (bufferCtor) {
    return bufferCtor.from(bytes).toString("base64");
  }
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const bufferCtor = (globalThis as { Buffer?: NodeBufferCtor }).Buffer;
  if (bufferCtor) {
    return new Uint8Array(bufferCtor.from(base64, "base64"));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  const source = view.buffer;
  if (source instanceof ArrayBuffer) {
    if (view.byteOffset === 0 && view.byteLength === source.byteLength) {
      return source;
    }
    return source.slice(view.byteOffset, view.byteOffset + view.byteLength);
  }
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy.buffer;
}
