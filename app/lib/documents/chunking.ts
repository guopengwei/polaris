export type ChunkManifestEntry = {
  id: string;
  index: number;
  checksum: string;
  start: number;
  end: number;
  preview: string;
  tokenEstimate: number;
};

export function normaliseText(input: string): string {
  return input.replace(/\r\n/gu, "\n").trim();
}

export async function computeSha256Hex(
  data: ArrayBuffer | Uint8Array,
): Promise<string> {
  const buffer = data instanceof Uint8Array ? data : new Uint8Array(data);
  let arrayBuffer: ArrayBuffer;
  if (buffer.buffer instanceof ArrayBuffer) {
    if (
      buffer.byteOffset === 0 &&
      buffer.byteLength === buffer.buffer.byteLength
    ) {
      arrayBuffer = buffer.buffer;
    } else {
      arrayBuffer = buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      );
    }
  } else {
    const copy = new Uint8Array(buffer.byteLength);
    copy.set(buffer);
    arrayBuffer = copy.buffer;
  }
  const digest = await crypto.subtle.digest("SHA-256", arrayBuffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function createChunkManifest(
  documentId: string,
  text: string,
  chunkSize = 2_000,
  overlap = 200,
): Promise<ChunkManifestEntry[]> {
  const manifest: ChunkManifestEntry[] = [];
  if (!text) {
    return manifest;
  }

  const content = normaliseText(text);
  const encoder = new TextEncoder();
  let index = 0;
  let start = 0;

  while (start < content.length) {
    const end = Math.min(start + chunkSize, content.length);
    const chunkText = content.slice(start, end);
    const checksum = await computeSha256Hex(encoder.encode(chunkText));
    manifest.push({
      id: `${documentId}::${index}`,
      index,
      checksum,
      start,
      end,
      preview: chunkText.slice(0, 160).trim(),
      tokenEstimate: Math.ceil(chunkText.length / 4),
    });
    index += 1;
    if (end >= content.length) {
      break;
    }
    start = Math.max(end - overlap, start + 1);
  }
  return manifest;
}
