// @vitest-environment node
import { expect, it } from "vitest";
import {
  checkBoard,
  checkChart,
  checkEducation,
  checkGuideline,
  checkOpinion,
  checkSearch,
  checkTranslation,
  checkTrialRows,
  discussionLanguage,
} from "~/lib/v2/qualification.server";
import { boardDigest } from "~/lib/v2/report-sources.server";
import { mtbExtraction, mtbSource } from "./fixtures/mtb-result";
import { frame, guidelineFixture, opinionFixture } from "./mocks/v2-reports";

const complete = { finishReason: "STOP", text: "{}", truncated: false };
const evidence = { decision: "d1", quote: "Record excerpt." };
const registry = {
  id: "registry-v1",
  criteria: [
    { id: "c1", kind: "exclusion" as const, text: "Example criterion" },
  ],
};
const binding = {
  registry: registry.id,
  kind: "exclusion" as const,
  text: "Example criterion",
};
const row = {
  criterionId: "c1",
  kind: "exclusion",
  registry: "registry-v1",
  text: "Example criterion",
  state: "unknown",
  citations: [],
  outlook: "unknown",
};
it("withholds generic success, missing guideline sections and unbound second opinions", () => {
  expect(() =>
    checkGuideline(
      complete,
      { version: "v1", text: "## Example", patient: evidence.quote },
      "v2",
    ),
  ).toThrow();
  expect(() =>
    checkGuideline(
      complete,
      { version: "v1", text: "## Example", patient: evidence.quote },
      "v1",
    ),
  ).toThrow();
  expect(() => checkOpinion(complete, [evidence], "patient")).toThrow();
});
it("checks each pinned criterion direction, required citations, unknowns and registry version", () => {
  const check = (finding: unknown, known = false) =>
    checkTrialRows(
      { ...complete, text: JSON.stringify([finding]) },
      registry,
      [evidence],
      known
        ? new Map([
            ["c1", { ...binding, state: "met" as const, decisions: ["d1"] }],
          ])
        : undefined,
    );
  expect(check(row)).toHaveLength(1);
  for (const override of [
    { kind: "inclusion" },
    { registry: "another" },
    { outlook: "conflict" },
    { state: "met", outlook: "conflict" },
    { available: true },
    { citations: ["missing"] },
    { citations: ["d1"] },
  ]) {
    expect(() => check({ ...row, ...override })).toThrow();
  }
  const met = { ...row, state: "met", citations: ["d1"] };
  expect(() => check({ ...met, outlook: "fit" }, true)).toThrow();
  expect(check({ ...met, outlook: "conflict" }, true)).toHaveLength(1);
  expect(() =>
    checkTrialRows({ ...complete, text: "[]" }, registry, [evidence]),
  ).toThrow();
});

it("requires the exact pinned board package and withholds interpretation without grounded claims", async () => {
  const source = (id: string, quote: string) => ({
    decision: id,
    assignment: id,
    attestation: id,
    document: id,
    revision: 1,
    quote,
    digest: "a".repeat(64),
  });
  const packet = {
    pathology: source("first", mtbSource.sourceText["patient:pathology"]),
    genomics: source("second", mtbSource.sourceText["patient:genomics"]),
  };
  const digest = await boardDigest(packet);
  const input = frame(mtbExtraction);
  const result = await checkBoard(input, packet, digest);
  expect(result.alterations[0]?.evidence[0]?.factId).toContain(digest);
  expect(result.tumorContext.stageOrGrade).toBeNull();
  expect(result.summary.assessmentStatus).toBe("partial");
  await expect(checkBoard(input, packet, "b".repeat(64))).rejects.toThrow();
  for (const override of [
    { revision: 2 },
    { quote: "different" },
    { decision: "new" },
    { digest: "b".repeat(64) },
  ]) {
    await expect(
      checkBoard(
        input,
        { ...packet, pathology: { ...packet.pathology, ...override } },
        digest,
      ),
    ).rejects.toThrow();
  }
  await expect(
    checkBoard(
      input,
      { pathology: packet.genomics, genomics: packet.pathology },
      digest,
    ),
  ).rejects.toThrow();
  await expect(
    boardDigest({ ...packet, pathology: packet.genomics }),
  ).rejects.toThrow();
});
it("rejects search packets and mismatched approvals even for an allowed category", () => {
  expect(() =>
    checkSearch(
      { topic: "oncology", category: "guidelines", text: "private" },
      true,
      true,
    ),
  ).toThrow();
  expect(() =>
    checkSearch({ topic: "oncology", category: "guidelines" }, true, false),
  ).toThrow();
  expect(() =>
    checkSearch({ topic: "oncology", category: "guidelines" }, true, true),
  ).toThrow();
});
it("requires all six education sections, empty medications, and verbatim chart drafts", async () => {
  const sections = [
    "diagnosis",
    "plan",
    "medications",
    "sideEffects",
    "dailyLife",
    "contacts",
  ].map((id, i) => ({
    id,
    entries: i === 0 ? [{ sourceRef: "patient:1", quote: evidence.quote }] : [],
  }));
  const frame = {
    ...complete,
    text: JSON.stringify({ status: "review_required", sections }),
  };
  expect((await checkEducation(frame, [evidence])).status).toBe(
    "review_required",
  );
  await expect(
    checkEducation({ ...frame, finishReason: "MAX_TOKENS" }, [evidence]),
  ).rejects.toThrow();
  await expect(
    checkEducation({ ...frame, truncated: true }, [evidence]),
  ).rejects.toThrow();
  const medication = sections.find((s) => s.id === "medications");
  if (!medication) throw new Error("Missing section");
  medication.entries = [{ sourceRef: "patient:1", quote: evidence.quote }];
  await expect(
    checkEducation(
      {
        ...frame,
        text: JSON.stringify({ status: "review_required", sections }),
      },
      [evidence],
    ),
  ).rejects.toThrow();
  expect(
    checkChart({ ...complete, text: JSON.stringify([evidence]) }, [evidence])
      .reviewRequired,
  ).toBe(true);
  expect(() =>
    checkChart(
      {
        ...complete,
        text: JSON.stringify([{ ...evidence, quote: "unsupported" }]),
      },
      [evidence],
    ),
  ).toThrow();
});
it("preserves the original revision, numbers and units and falls back to English for trial PDFs", () => {
  const original = {
    id: "a",
    revision: 2,
    language: "en",
    text: "Sample 3.50 mg/L.",
  };
  const input = {
    artifact: "a",
    revision: 2,
    from: "en",
    to: "zh",
    model: "fixture",
    version: "t1",
    at: "2026-12-11T00:00:00Z",
    text: "示例 3.50 mg/L。",
    reviewed: true,
  };
  expect(checkTranslation(original, input).text).toBe(input.text);
  for (const override of [
    { revision: 1 },
    { text: "示例 3.50 mg。" },
    { text: "示例 3.05 mg/L。" },
    { reviewed: false },
  ])
    expect(() =>
      checkTranslation(original, { ...input, ...override }),
    ).toThrow();
  expect(discussionLanguage("ar")).toEqual({
    requested: "ar",
    effective: "en",
    reason: "trial-pdf-english-only",
  });
});

it("checks the actual section, every excerpt, paths and unassessed inherited risk", () => {
  const pin = {
    patient: evidence.quote,
    version: "sample-2",
    text: "## Records\nReview the record.\n## Other\nOther excerpt.",
  };
  const check = (report: unknown, text = pin.text) =>
    checkGuideline(frame(report), { ...pin, text }, pin.version);
  function finding(report: ReturnType<typeof guidelineFixture>) {
    const item = report.evidenceAssessment?.findings[0];
    if (!item) throw new Error("Missing finding");
    return item;
  }
  const good = guidelineFixture(evidence.quote);
  expect(check(good).executiveSummary).toBe(evidence.quote);
  expect(() =>
    check(good, "## Records\nOther excerpt.\n## Other\nReview the record."),
  ).toThrow();
  expect(() => check(good, pin.text + "\n## Records\nOther.")).toThrow();
  for (const change of [
    { reportPaths: [] },
    { statement: "Unsupported conclusion." },
    {
      sourceExcerpts: [
        ...(finding(good).sourceExcerpts ?? []),
        { sourceRef: "patient:1", quote: "fabricated" },
      ],
    },
    { guidelineSections: ["Records", "Other"] },
  ]) {
    const bad = structuredClone(good);
    Object.assign(finding(bad), change);
    expect(() => check(bad)).toThrow();
  }
  const risk = structuredClone(good);
  risk.holisticCare.psychosocial.familialPattern = "likely_sporadic";
  finding(risk).reportPaths?.push(
    "$.holisticCare.psychosocial.familialPattern",
  );
  expect(() => check(risk)).toThrow();
});
it("withholds unbound opinion text and prevents invalid audiences from selecting professional fields", () => {
  const good = opinionFixture(evidence.decision, evidence.quote);
  const read = (row: unknown) =>
    checkOpinion(frame(row), [evidence], "patient");
  expect(read(good)?.executiveSummary).toBe(evidence.quote);
  expect(JSON.stringify(read(good))).not.toMatch(
    /Professional review|patient:d1/,
  );
  expect(
    checkOpinion(frame(good), [evidence], "professional")?.candidAssessment,
  ).toBe(good.candidAssessment);
  for (const change of [
    { executiveSummary: "Injected text." },
    { keyTakeaways: ["Other conclusion."] },
    {
      diagnosticCertainty: { ...good.diagnosticCertainty, assessment: "high" },
    },
    {
      treatmentReview: {
        ...good.treatmentReview,
        alignmentWithStandards: "Unsupported.",
      },
    },
    {
      evidenceBindings: [
        { ...good.evidenceBindings[0], statement: "unrelated" },
      ],
    },
    {
      patientActions: [
        {
          action: "Unsupported.",
          urgency: "routine",
          rationale: "Unsupported.",
        },
      ],
    },
  ])
    expect(() => read({ ...good, ...change })).toThrow();
  expect(() =>
    checkOpinion(frame(good), [evidence], "unknown" as "patient"),
  ).toThrow();
});
it("does not let duplicate assessed IDs stand in for another source or treat non-criteria as exclusions", () => {
  const proof = new Map([
    ["c1", { ...binding, state: "met" as const, decisions: ["d1", "d1"] }],
  ]);
  const rows = frame([
    { ...row, state: "met", outlook: "conflict", citations: ["d1", "d2"] },
  ]);
  expect(() =>
    checkTrialRows(
      rows,
      registry,
      [evidence, { decision: "d2", quote: "Other record." }],
      proof,
    ),
  ).toThrow();
  expect(() =>
    checkTrialRows(
      frame([row]),
      registry,
      [evidence],
      new Map([["missing", { ...binding, state: "met", decisions: ["d1"] }]]),
    ),
  ).toThrow();
});

it("rejects ambiguous proof at runtime and preserves inclusion and exclusion direction", () => {
  for (const kind of ["inclusion", "exclusion"] as const) {
    const version = {
      id: registry.id,
      criteria: [{ id: "c1", text: row.text, kind }],
    };
    for (const state of ["met", "not_met", "unknown"] as const) {
      const assessed = new Map([
        [
          "c1",
          {
            ...binding,
            kind,
            state: state as "met" | "not_met",
            decisions: ["d1"],
          },
        ],
      ]);
      const outlook =
        (kind === "inclusion") === (state === "met") ? "fit" : "conflict";
      const check = (label: string) =>
        checkTrialRows(
          frame([{ ...row, kind, state, outlook: label, citations: ["d1"] }]),
          version,
          [evidence],
          assessed,
        );
      if (state === "unknown") expect(() => check(outlook)).toThrow();
      else expect(check(outlook)).toHaveLength(1);
      expect(() => check(outlook === "fit" ? "conflict" : "fit")).toThrow();
    }
  }
});

it("rejects a finding reused under a different registry version, criterion text or direction", () => {
  const proof = new Map([
    [
      "c1",
      {
        registry: registry.id,
        kind: "exclusion" as const,
        text: row.text,
        state: "met" as const,
        decisions: ["d1"],
      },
    ],
  ]);
  for (const change of [
    { registry: "registry-v2" },
    { text: "A different criterion" },
    { kind: "inclusion" as const },
  ]) {
    const input = {
      ...row,
      ...change,
      state: "met",
      outlook: change.kind === "inclusion" ? "fit" : "conflict",
      citations: ["d1"],
    };
    const selected = {
      id: input.registry,
      criteria: [
        {
          id: "c1",
          text: input.text,
          kind: input.kind as "inclusion" | "exclusion",
        },
      ],
    };
    expect(() =>
      checkTrialRows(frame([input]), selected, [evidence], proof),
    ).toThrow();
  }
});
