import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export function sha256(value) {
  return `sha256:${createHash("sha256").update(value).digest("hex")}`;
}

export function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, canonical(entry)]),
  );
}

function signature(digest, key) {
  return `hmac-sha256:${createHmac("sha256", key).update(digest).digest("hex")}`;
}

export function signManifest(payload, key) {
  const manifestDigest = sha256(JSON.stringify(payload));
  return {
    ...payload,
    manifestDigest,
    signature: key ? signature(manifestDigest, key) : null,
  };
}

export function verifyPreparedManifest(manifest, key) {
  if (manifest.runtimeMode !== "case_refresh")
    throw new Error("release_manifest_digest_mismatch");
  verifySignedPayload(manifest, key);
}

export function verifySignedPayload(manifest, key) {
  if (!key) throw new Error("release_manifest_signing_key_required");
  const { manifestDigest, signature: received, ...payload } = manifest;
  if (sha256(JSON.stringify(canonical(payload))) !== manifestDigest)
    throw new Error("release_manifest_digest_mismatch");

  const expected = Buffer.from(signature(manifestDigest, key));
  const actual = Buffer.from(typeof received === "string" ? received : "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    throw new Error("release_manifest_signature_mismatch");
}
