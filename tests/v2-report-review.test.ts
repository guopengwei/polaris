// @vitest-environment node

import { previewReport } from "@workers/workflows/report-preview";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { expect, it } from "vitest";
import { mutate } from "~/lib/v2/care.server";
import {
  boardDigest,
  withReviewedSources,
} from "~/lib/v2/report-sources.server";
import { mtbExtraction, mtbSource } from "./fixtures/mtb-result";
import {
  frame,
  guidelineFixture,
  opinionFixture,
  reportCase,
} from "./mocks/v2-reports";

async function pdfText(bytes: Uint8Array) {
  const pdf = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  const text: string[] = [];
  try {
    for (let page = 1; page <= pdf.numPages; page++) {
      const content = await (await pdf.getPage(page)).getTextContent();
      for (const item of content.items) if ("str" in item) text.push(item.str);
    }
    return text.join(" ").replace(/\s+/g, " ");
  } finally {
    await pdf.destroy();
  }
}

it("checks scoped inspection and attestation on both sides of rendering, including revocation", async () => {
  const { db, nora, mei, kai, share, grant } = await reportCase();
  const { assignment, attest, decision, quote } = await share("Sample note.");
  const sources = [assignment];
  const job = {
    family: "opinion",
    frame: frame(opinionFixture(decision, quote)),
    audience: "professional",
  } as const;
  const run = () =>
    withReviewedSources(db, nora, "mei", sources, (rows) =>
      previewReport(rows, job),
    );
  await expect(run()).rejects.toMatchObject({ status: 404 });
  await attest();
  for (const [actor, which] of [
    [mei, "mei"],
    [kai, "mei"],
    [nora, "kai"],
  ] as const)
    await expect(
      withReviewedSources(db, actor, which, sources, async () => true),
    ).rejects.toMatchObject({ status: 404 });
  const result = await run();
  expect(await pdfText(result.pdf)).toContain("Professional review required.");
  const patient = await withReviewedSources(db, nora, "mei", sources, (rows) =>
    previewReport(rows, { ...job, audience: "patient" }),
  );
  expect(patient.lines.join(" ")).not.toMatch(/Professional review|patient:/);
  const text = await pdfText(patient.pdf);
  expect(text).toContain(quote);
  expect(text).not.toMatch(/Professional review|patient:/);
  await expect(
    withReviewedSources(db, nora, "mei", sources, async (rows) => {
      const output = await previewReport(rows, job);
      await mutate(db, mei, "mei", "remove", { kind: "revoke", grant });
      return output;
    }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(run()).rejects.toMatchObject({ status: 404 });
});

it("binds both tumor board revisions and withholds the superseded pair", async () => {
  const { db, nora, mei, share } = await reportCase();
  const first = await share(mtbSource.sourceText["patient:pathology"]);
  const second = await share(mtbSource.sourceText["patient:genomics"]);
  await first.attest();
  await second.attest();
  const ids = [first.assignment, second.assignment];
  const digest = await withReviewedSources(
    db,
    nora,
    "mei",
    ids,
    async ([pathology, genomics]) => {
      if (!pathology || !genomics) throw new Error("Missing source");
      return boardDigest({ pathology, genomics });
    },
  );
  const job = { family: "board", frame: frame(mtbExtraction), digest } as const;
  for (const audience of ["professional", "patient"] as const) {
    const result = await withReviewedSources(db, nora, "mei", ids, (rows) =>
      previewReport(rows, { ...job, audience }),
    );
    const text = await pdfText(result.pdf);
    expect(text).toContain("Partial");
    if (audience === "patient")
      expect(text).not.toMatch(/KRAS|G12D|patient:genomics/);
    else {
      expect(text).toContain("KRAS");
      expect(text).not.toMatch(/Tier II|Pathogenic/);
    }
  }
  await mutate(db, mei, "mei", "withdraw", {
    kind: "withdraw",
    document: first.document,
    revision: 2,
  });
  await expect(
    withReviewedSources(db, nora, "mei", ids, async () => true),
  ).rejects.toMatchObject({ status: 404 });
});

it("rehearses guideline, trial discussion, education and chart projections without publishing or billing", async () => {
  const { db, nora, share } = await reportCase();
  const src = await share("Sample excerpt.");
  await src.attest();
  const preview = (job: Parameters<typeof previewReport>[1]) =>
    withReviewedSources(db, nora, "mei", [src.assignment], (rows) =>
      previewReport(rows, job),
    );
  const guideline = await preview({
    family: "guideline",
    frame: frame(guidelineFixture(src.quote)),
    selected: "v2",
    version: "v2",
    text: "## Records\nReview the record.",
  });
  expect(await pdfText(guideline.pdf)).toContain("Records");
  const registry = {
    id: "r1",
    criteria: [
      { id: "c", text: "Sample criterion", kind: "inclusion" as const },
    ],
  };
  const trial = await preview({
    family: "trial",
    registry,
    requested: "zh",
    frame: frame([
      {
        registry: "r1",
        criterionId: "c",
        text: "Sample criterion",
        kind: "inclusion",
        state: "unknown",
        citations: [],
        outlook: "unknown",
      },
    ]),
  });
  expect(trial.language).toEqual({
    requested: "zh",
    effective: "en",
    reason: "trial-pdf-english-only",
  });
  expect(await pdfText(trial.pdf)).toContain("unknown");
  const sections = [
    "diagnosis",
    "plan",
    "medications",
    "sideEffects",
    "dailyLife",
    "contacts",
  ].map((id, i) => ({
    id,
    entries: i === 0 ? [{ quote: src.quote, sourceRef: "patient:1" }] : [],
  }));
  const education = await preview({
    family: "education",
    frame: frame({ status: "review_required", sections }),
  });
  expect(await pdfText(education.pdf)).toContain(src.quote);
  const chart = await preview({
    family: "chart",
    frame: frame([{ decision: src.decision, quote: src.quote }]),
  });
  expect(await pdfText(chart.pdf)).toContain("Draft");
  await expect(
    preview({ family: "chart", frame: { ...frame([]), truncated: true } }),
  ).rejects.toThrow();
  for (const table of ["ai_runs", "ai_artifacts", "credit_ledger"]) {
    expect(await db.prepare("SELECT count(*) n FROM " + table).first("n")).toBe(
      0,
    );
  }
});
