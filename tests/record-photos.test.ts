// @vitest-environment node

import { crc32 } from "node:zlib";
import { expect, it } from "vitest";
import {
  acceptUpload,
  completeIngestion,
  downloadOriginal,
  readRecords,
} from "~/lib/v2/records.server";
import { issueLink, submitLink } from "~/lib/v2/upload-link.server";
import { confirmedManager } from "./mocks/care-space";
import { submitted } from "./mocks/v2-records";

// Synthetic 32 × 16 JPEG. Some exporters align the last block after EOI.
const jpeg = Buffer.from(
  "/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAQACADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKpAAAB//9k=",
  "base64",
);

// Format identifier, four reserved bytes, and a synthetic 16-byte value.
const trailer = Buffer.from(
  "cc4bcc9b000000000102030405060708090a0b0c0d0e0f10",
  "hex",
);
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);
function dimensions(width: number, height: number) {
  const bytes = Buffer.from(png);
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  bytes.writeUInt32BE(crc32(bytes.subarray(12, 29)), 29);
  return bytes;
}
it("rejects malformed, mismatched and oversized photos before writing originals", async () => {
  const { db, mei } = await submitted();
  let writes = 0;
  const storage = {
    put: async () => {
      writes++;
      return {};
    },
  } as unknown as R2Bucket;
  const corrupt = Buffer.from(png);
  corrupt[42] = 23;
  for (const [type, bytes] of [
    ["image/png", png.slice(0, 8)],
    ["image/png", png.slice(0, -12)],
    ["image/png", corrupt],
    ["image/png", dimensions(0, 1)],
    ["image/png", dimensions(4100, 4100)],
    ["image/png", dimensions(1, 10000)],
    ["image/jpeg", png],
    ["image/jpeg", jpeg.subarray(0, -2)],
    ["image/jpeg", Buffer.concat([jpeg, jpeg])],
    ["image/jpeg", Buffer.concat([jpeg.subarray(0, -2), trailer])],
    ["image/jpeg", Buffer.concat([jpeg, trailer.subarray(0, 23)])],
    ["image/jpeg", Buffer.concat([jpeg, trailer, Buffer.from([0])])],
    [
      "image/jpeg",
      Buffer.concat([jpeg, Buffer.alloc(4, 1), trailer.subarray(4)]),
    ],
    [
      "image/jpeg",
      Buffer.concat([
        jpeg,
        trailer.subarray(0, 4),
        Buffer.alloc(4, 1),
        trailer.subarray(8),
      ]),
    ],
    ["image/jpeg", Buffer.concat([jpeg, Buffer.from("other content")])],
    ["image/jpeg", Buffer.from("ffd8ffe000104a464946ffd9", "hex")],
    ["image/jpeg", Buffer.from("ffd8ffda0002ff00ffd9", "hex")],
  ] as const) {
    const file = new File([new Uint8Array(bytes)], "sample", { type });
    await expect(
      acceptUpload(db, storage, mei, "mei", "badphoto", file),
    ).rejects.toMatchObject({ status: 400 });
  }
  expect(writes).toBe(0);
});
it("previews a verified original only within its current audience and never adds it to the snapshot", async () => {
  const f = await submitted();
  const { db, storage, mei, lin, kai } = f;
  await confirmedManager(f);
  const file = new File([png], "sample.png", { type: "image/png" });
  const { id } = await acceptUpload(db, storage, mei, "mei", "photo", file);
  await completeIngestion(db, storage, id);
  const records = await readRecords(db, mei, "mei");
  expect(records.documents.find((row) => row.id === id)).toMatchObject({
    status: "original",
    extracted: null,
    rows: [],
    dates: [],
    history: [],
  });
  expect(records.snapshot?.sources ?? []).toEqual([]);
  const response = await downloadOriginal(
    db,
    storage,
    mei,
    "mei",
    id,
    "preview",
  );
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(response.headers.get("content-type")).toBe(file.type);
  expect(Buffer.from(await response.arrayBuffer())).toEqual(png);
  for (const actor of [lin, kai]) {
    await expect(
      downloadOriginal(db, storage, actor, "mei", id, "preview"),
    ).rejects.toMatchObject({ status: 404 });
  }
  await expect(
    downloadOriginal(db, storage, mei, "mei", f.id, "preview"),
  ).rejects.toMatchObject({ status: 404 });
  const tampered = {
    get: async () => ({
      arrayBuffer: async () => dimensions(2, 2).buffer.slice(0, 4),
    }),
  } as unknown as R2Bucket;
  await expect(
    downloadOriginal(db, tampered, mei, "mei", id, "preview"),
  ).rejects.toMatchObject({ status: 503 });
});

it("counts a rejected guest photo attempt and rechecks reader authority after fetching the original", async () => {
  const { db, storage, mei, sqlite } = await submitted();
  const link = await issueLink(db, mei, "mei");
  const file = new File([png], "photo.png", { type: "image/png" });
  await expect(
    submitLink(
      db,
      storage,
      link.token,
      new File([png.subarray(0, 8)], "short.png", { type: file.type }),
      link.id,
    ),
  ).rejects.toMatchObject({ status: 400 });
  expect(
    await db
      .prepare("SELECT attempts,document FROM upload_links WHERE id=?")
      .bind(link.id)
      .first(),
  ).toEqual({ attempts: 1, document: null });
  const { id } = await submitLink(db, storage, link.token, file, link.id);
  await expect(
    submitLink(db, storage, link.token, file, link.id),
  ).rejects.toMatchObject({ status: 404 });
  await completeIngestion(db, storage, id);
  const interrupted = {
    get: async (key: string) => {
      const object = await storage.get(key);
      sqlite.run("DELETE FROM session WHERE id='mei'");
      return object;
    },
  } as unknown as R2Bucket;
  await expect(
    downloadOriginal(db, interrupted, mei, "mei", id, "preview"),
  ).rejects.toMatchObject({ status: 404 });
});

it.each([
  ["padded", Buffer.from([0, 0, 13, 10])],
  ["with a 24-byte trailer", trailer],
] as const)(
  "preserves a JPEG %s through ingestion, download and preview",
  async (_, suffix) => {
    const { db, storage, mei } = await submitted();
    const padded = Buffer.concat([jpeg, suffix]);
    const { id } = await acceptUpload(
      db,
      storage,
      mei,
      "mei",
      "padded",
      new File([padded], "示例 (1).jpg", { type: "image/jpeg" }),
    );
    await completeIngestion(db, storage, id);
    for (const mode of ["download", "preview"] as const) {
      const response = await downloadOriginal(
        db,
        storage,
        mei,
        "mei",
        id,
        mode,
      );
      expect(Buffer.from(await response.arrayBuffer())).toEqual(padded);
    }
  },
);
