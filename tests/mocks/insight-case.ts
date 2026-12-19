import { mutate } from "~/lib/v2/care.server";
import { acceptUpload, completeIngestion } from "~/lib/v2/records.server";
import { submitted } from "./v2-records";

export async function insightCase(
  quote = "HER2: Positive (3+)\n2026-01-03 Biopsy pending",
) {
  const f = await submitted();
  const ctx = { db: f.db, actor: f.mei, caseId: "mei" };
  const { id: document } = await acceptUpload(
    f.db,
    f.storage,
    f.mei,
    "mei",
    "record",
    new File([`🧪 2026-01-04\nPSA 80 ng/mL\n${quote}`], "case.txt", {
      type: "text/plain",
    }),
  );
  await completeIngestion(f.db, f.storage, document);
  const { id: snapshot } = await mutate(f.db, f.mei, "mei", "select", {
    kind: "review",
    document,
    revision: 1,
    date: "2026-01-04",
    quote,
  });
  return {
    ...f,
    ctx,
    quote,
    snapshot,
    document,
    selection: { snapshot, decisions: [snapshot], language: "en", key: "new" },
  };
}
export function google(output: unknown, before?: () => Promise<unknown>) {
  return {
    env: { GEMINI_API_KEY: "fixture", GEMINI_MODEL: "gemini-4-hydrogen" },
    send: async () => {
      await before?.();
      return Response.json({
        candidates: [
          {
            finishReason: "STOP",
            content: { parts: [{ text: JSON.stringify(output) }] },
          },
        ],
      });
    },
  };
}
