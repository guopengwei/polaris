// @vitest-environment node
import { expect, it } from "vitest";
import { mutate } from "~/lib/v2/care.server";
import { guidelineReview } from "~/lib/v2/guideline-review.server";
import { acceptUpload, completeIngestion } from "~/lib/v2/records.server";
import { submitted } from "./mocks/v2-records";

async function sample() {
  const f = await submitted();
  const { db, storage, mei } = f;
  const quote = "Biopsy report. HER2 testing pending.";
  const { id } = await acceptUpload(
    db,
    storage,
    mei,
    "mei",
    "two",
    new File([`2026-09-10. ${quote} Private margin.`], "case.txt", {
      type: "text/plain",
    }),
  );
  await completeIngestion(db, storage, id);
  const { id: snapshot } = await mutate(db, mei, "mei", "review", {
    kind: "review",
    document: id,
    revision: 1,
    date: "2026-09-10",
    quote,
  });
  return {
    ...f,
    document: id,
    quote,
    input: { snapshot, guideline: "Breast Cancer" },
  };
}
it("pairs current record mentions with the selected edition and distinguishes unmentioned topics", async () => {
  const { db, mei, input, quote } = await sample();
  const result = await guidelineReview(db, mei, "mei", input);
  expect(result).toMatchObject({
    title: "Breast Cancer",
    version: "2.2026",
    sources: [{ quote, date: "2026-09-10", decision: input.snapshot }],
  });
  expect(result.topics).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        key: "biomarkers",
        heading: "Biomarkers and Molecular Testing",
        matches: [{ index: 0, terms: ["HER2"] }],
        passage: expect.stringContaining("HER2 testing"),
      }),
      expect.objectContaining({
        key: "followUp",
        matches: [],
        subtopics: expect.arrayContaining(["Monitoring Metastatic Disease"]),
      }),
    ]),
  );
  expect(JSON.stringify(result)).not.toMatch(/Private margin|Test A/);
});

it("withholds the review from helpers, invalid selections and withdrawn snapshots", async () => {
  const { db, mei, lin, input, document } = await sample();
  await expect(guidelineReview(db, lin, "mei", input)).rejects.toMatchObject({
    status: 404,
  });
  await expect(
    guidelineReview(db, mei, "mei", { ...input, guideline: "Unknown" }),
  ).rejects.toMatchObject({ status: 400 });
  await mutate(db, mei, "mei", "withdraw", {
    kind: "withdraw",
    document,
    revision: 2,
  });
  await expect(guidelineReview(db, mei, "mei", input)).rejects.toMatchObject({
    status: 404,
  });
});

it("only sends selected text after consent and binds each comparison to the correct record and section", async () => {
  const { guidelineDiscussion } = await import(
    "~/lib/v2/guideline-review.server"
  );
  const { db, mei, input, quote, document } = await sample();
  const { edition } = await guidelineReview(db, mei, "mei", input);
  expect(edition).toMatch(/^[a-f0-9]{64}$/);
  const data = {
    ...input,
    edition,
    language: "en",
    consent: true,
    decisions: [input.snapshot],
  };
  const env = { GEMINI_API_KEY: "fake-key", GEMINI_MODEL: "gemini-4-hydrogen" };
  const finding = {
    source: 0,
    quote: "HER2 testing pending.",
    heading: "Biomarkers and Molecular Testing",
    reference:
      "HER2 testing is recommended for every new primary or newly metastatic breast cancer using validated IHC and/or ISH methods.",
    comparison: "The excerpt mentions testing but does not give a result.",
    question: "How will we review the HER2 result?",
  };
  let calls = 0;
  const reply =
    (row = finding) =>
    async (_url: unknown, init?: RequestInit) => {
      calls++;
      const body = String(init?.body);
      expect(body).toContain(quote);
      expect(body).toContain(finding.reference);
      expect(body).not.toContain(input.snapshot);
      expect(body).not.toMatch(/Private margin|Test A|fake-key/);
      return Response.json({
        candidates: [
          {
            finishReason: "STOP",
            content: { parts: [{ text: JSON.stringify({ findings: [row] }) }] },
          },
        ],
      });
    };
  for (const change of [
    { consent: false },
    { edition: "0".repeat(64) },
    { decisions: ["other"] },
    { decisions: [] },
  ]) {
    await expect(
      guidelineDiscussion(db, mei, "mei", { ...data, ...change }, env, reply()),
    ).rejects.toMatchObject({ status: expect.any(Number) });
  }
  expect(calls).toBe(0);
  expect(await guidelineDiscussion(db, mei, "mei", data, env, reply())).toEqual(
    { findings: [finding] },
  );
  for (const change of [
    { quote: "HER2 positive" },
    { heading: "Scope" },
    { comparison: "You should start treatment." },
    { source: 4 },
  ]) {
    await expect(
      guidelineDiscussion(
        db,
        mei,
        "mei",
        data,
        env,
        reply({ ...finding, ...change }),
      ),
    ).rejects.toMatchObject({ status: 502 });
  }
  await expect(
    guidelineDiscussion(db, mei, "mei", data, env, async (...args) => {
      await mutate(db, mei, "mei", "withdraw", {
        kind: "withdraw",
        document,
        revision: 2,
      });
      return reply()(...args);
    }),
  ).rejects.toMatchObject({ status: 404 });
});

it("offers a guideline from the patient's condition and retires the prior review when it changes", async () => {
  const { insights } = await import("~/lib/v2/analysis.server");
  const { db, mei, input } = await sample();
  const before = await insights(db, mei, "mei");
  expect(before.suggestedGuideline).toBeNull();
  await mutate(db, mei, "mei", "condition", {
    kind: "condition",
    confirmed: true,
    revision: 1,
    selection: { provenance: "personal", label: "Breast Cancer" },
  });
  const after = await insights(db, mei, "mei");
  expect(after.suggestedGuideline).toBe("Breast Cancer");
  await expect(guidelineReview(db, mei, "mei", input)).rejects.toMatchObject({
    status: 404,
  });
});

it("offers only references with reviewable material and identifies the edition for each", async () => {
  const { NCCN_GUIDELINE_IDS } = await import("~/lib/guidelines/nccn-ids");
  const { db, mei, input } = await sample();
  const missing: string[] = [];
  for (const guideline of NCCN_GUIDELINE_IDS) {
    const request = guidelineReview(db, mei, "mei", { ...input, guideline });
    if (guideline === "NCCN Guidelines for Hepatobiliary Cancers") {
      await expect(request).rejects.toMatchObject({ status: 400 });
      continue;
    }
    const result = await request;
    if (!result.version || !result.topics.length) missing.push(guideline);
  }
  expect(missing).toEqual([]);
});
