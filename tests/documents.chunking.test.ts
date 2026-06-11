import { describe, expect, it } from "vitest";

import {
  computeSha256Hex,
  createChunkManifest,
  normaliseText,
} from "~/lib/documents/chunking";

describe("document chunking helpers", () => {
  it("normalises CRLF text before chunking", async () => {
    const manifest = await createChunkManifest("doc-1", "alpha\r\nbeta", 20, 5);

    expect(normaliseText("alpha\r\nbeta")).toBe("alpha\nbeta");
    expect(manifest).toEqual([
      {
        id: "doc-1::0",
        index: 0,
        checksum: await computeSha256Hex(
          new TextEncoder().encode("alpha\nbeta"),
        ),
        start: 0,
        end: 10,
        preview: "alpha\nbeta",
        tokenEstimate: 3,
      },
    ]);
  });

  it("creates overlapping chunks with stable ids", async () => {
    const manifest = await createChunkManifest("doc-2", "abcdefghij", 6, 2);

    expect(manifest.map((chunk) => [chunk.id, chunk.start, chunk.end])).toEqual(
      [
        ["doc-2::0", 0, 6],
        ["doc-2::1", 4, 10],
      ],
    );
    expect(manifest[1]?.preview).toBe("efghij");
  });

  it("computes the same SHA-256 for ArrayBuffer and Uint8Array inputs", async () => {
    const bytes = new TextEncoder().encode("stable text");
    await expect(computeSha256Hex(bytes)).resolves.toBe(
      await computeSha256Hex(bytes.buffer.slice(0)),
    );
  });
});
