import { describe, expect, it } from "vitest";
import {
  mtbExtractionSchema,
  mtbResultV1Schema,
  parseMtbResult,
  resolveMolecularTumorBoardReportVersions,
} from "~/lib/analysis-report/mtb-result";
import { resolveAnalysisReportCompatibility } from "~/lib/analysis-report/versioning";
import { mtbResultFixture } from "./fixtures/mtb-result";

describe("structured MTB contract", () => {
  it("roundtrips valid results and safely rejects corrupt or unknown schemas", () => {
    const result = mtbResultFixture();
    expect(parseMtbResult(JSON.stringify(result))).toEqual(result);
    expect(parseMtbResult("broken")).toBeNull();
    expect(parseMtbResult({ ...result, schema: "v2" })).toBeNull();
    expect(mtbExtractionSchema.safeParse({}).success).toBe(false);
  });
  it("rejects dangling references and alteration links", () => {
    const result = mtbResultFixture();
    result.alterations[0]!.evidence[0]!.sourceRef = "ext:missing";
    expect(mtbResultV1Schema.safeParse(result).success).toBe(false);
    const second = mtbResultFixture();
    second.discussionItems[0]!.alterationIds = ["missing"];
    expect(parseMtbResult(second)).toBeNull();
  });
  it("requires quoted source evidence and disallows invented unclassified levels", () => {
    const result = mtbResultFixture();
    result.alterations[0]!.tier = {
      system: "amp_asco_cap",
      level: "II",
      basis: "source_reported",
      rationale: "Reported tier",
      evidence: [{ sourceRef: "patient:genomics", locator: "Variants" }],
    };
    expect(parseMtbResult(result)).toBeNull();
    result.alterations[0]!.tier.evidence[0]!.quote = "KRAS G12D — Tier II";
    expect(parseMtbResult(result)).not.toBeNull();
    result.alterations[0]!.tier.basis = "none";
    expect(parseMtbResult(result)).toBeNull();
  });
  it.each(["summary", "rationale", "notes", "discussion"])(
    "rejects directives and dosing in %s",
    (field) => {
      for (const text of [
        "You should start treatment.",
        "Take 100 mg daily.",
      ]) {
        const r = mtbResultFixture();
        if (field === "summary") r.summary.plainLanguage = text;
        if (field === "rationale") r.alterations[0]!.tier.rationale = text;
        if (field === "notes") r.alterations[0]!.clinicalNotes = [text];
        if (field === "discussion") r.discussionItems[0]!.question = text;
        expect(parseMtbResult(r)).toBeNull();
      }
    },
  );
  it("accepts 6/7/8 during rollout and chooses 8 only with exact flags", () => {
    for (const promptVersion of [6, 7, 8])
      expect(
        resolveAnalysisReportCompatibility("molecular_tumor_board", {
          promptVersion,
          schemaVersion: 2,
        }).compatibility,
      ).toBe("current");
    expect(
      resolveMolecularTumorBoardReportVersions({
        ANALYSIS_REPORT_V2_MTB: "true",
        MTB_STRUCTURED_RESULT_V1: "true",
      }).promptVersion,
    ).toBe(8);
    expect(
      resolveMolecularTumorBoardReportVersions({
        ANALYSIS_REPORT_V2_MTB: "true",
        MTB_STRUCTURED_RESULT_V1: "false",
      }).promptVersion,
    ).toBe(6);
  });
});

it("preserves legacy flag whitespace normalization", () => {
  expect(
    resolveMolecularTumorBoardReportVersions({
      MTB_PROMPT_V5: " FALSE ",
      ANALYSIS_REPORT_V2_MTB: "true",
      MTB_STRUCTURED_RESULT_V1: "true",
    }),
  ).toEqual({ promptVersion: 4, schemaVersion: 1 });
});
