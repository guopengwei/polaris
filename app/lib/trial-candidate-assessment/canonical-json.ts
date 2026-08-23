export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value)
      .filter(([, child]) => child !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => `${JSON.stringify(key)}:${stableJson(child)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export async function digestCanonicalJson(value: unknown): Promise<string> {
  return digestCanonicalText(stableJson(value));
}

export async function digestCanonicalText(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return `sha256:${Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")}`;
}

export async function gzipCanonicalJson(value: unknown): Promise<Uint8Array> {
  const source = new Response(stableJson(value)).body;
  if (!source) throw new Error("canonical-json-compression-failed");
  const compressed = source.pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(compressed).arrayBuffer());
}

export async function gunzipCanonicalJson(bytes: ArrayBuffer): Promise<{
  value: unknown;
  text: string;
}> {
  const source = new Response(bytes).body;
  if (!source) throw new Error("canonical-json-decompression-failed");
  const decompressed = source.pipeThrough(new DecompressionStream("gzip"));
  const text = await new Response(decompressed).text();
  const value: unknown = JSON.parse(text);
  if (stableJson(value) !== text) {
    throw new Error("non-canonical-json-artifact");
  }
  return { value, text };
}
