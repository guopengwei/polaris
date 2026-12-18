import { acceptUpload, completeIngestion } from "~/lib/v2/records.server";
import { fixture } from "./care-space";
export async function submitted(database?: import("sql.js").Database) {
  const f = await fixture(database);
  const objects = new Map<string, Uint8Array>();
  const storage = {
    put: async (key: string, bytes: Uint8Array, options?: R2PutOptions) => {
      const condition = options?.onlyIf;
      if (
        condition &&
        "etagDoesNotMatch" in condition &&
        condition.etagDoesNotMatch === "*" &&
        objects.has(key)
      )
        return null;
      objects.set(key, bytes.slice());
      return { key };
    },
    list: async ({
      prefix,
      limit = 1000,
    }: {
      prefix: string;
      limit?: number;
    }) => {
      const keys = [...objects.keys()].filter((k) => k.startsWith(prefix));
      return {
        objects: keys.slice(0, limit).map((key) => ({ key })),
        truncated: keys.length > limit,
      };
    },
    delete: async (key: string) => {
      objects.delete(key);
    },
    head: async (key: string) => (objects.has(key) ? { key } : null),
    get: async (key: string) => {
      const bytes = objects.get(key);
      return bytes ? { arrayBuffer: async () => bytes.slice().buffer } : null;
    },
  } as unknown as R2Bucket;
  const file = new File(
    ["Sample report on 2026-11-14. Test A: 7 units."],
    "sample.txt",
    { type: "text/plain" },
  );
  const { id } = await acceptUpload(f.db, storage, f.mei, "mei", "one", file);
  await completeIngestion(f.db, storage, id);
  return { ...f, id, file, storage };
}
