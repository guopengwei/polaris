// Offline qualification only. No provider, database, job admission or release
// authority. The inputs on the trusted side come from synthetic fixtures.
import {
  getEnhancedEvidenceValidationIssues,
  sanitizeGuidelineEvidenceBindings,
} from "@workers/guideline/evidence";
import { assembleMtbResult } from "@workers/molecular-tumor-board/result-assembly";
import { processPatientEducation } from "@workers/pro-reports/patient-education";
import { z } from "zod";
import release from "../../../config/v2/release-contracts.json";
import { findClinicalDirectiveIssues } from "../analysis-report/clinical-directives";
import {
  mtbExtractionSchema,
  mtbResultV1Schema,
} from "../analysis-report/mtb-result";
import { validateGuidelineAnalysisPayload } from "../guideline/report";
import {
  normalizeSecondOpinionPayload,
  patientSecondOpinionProjection,
  secondOpinionSchema,
} from "../second-opinion/contract";
import type { RegistryCriterion } from "../trial-candidate-assessment/contracts";
import { quantities } from "./quantities";
import { type BoardPackage, boardDigest } from "./report-sources.server";

type Frame = { finishReason: string; text: string; truncated: boolean };
const excerpt = z.strictObject({
  decision: z.string().min(1),
  quote: z.string().trim().min(1),
});
type Excerpt = z.infer<typeof excerpt>;
function requireMatch(ok: unknown): asserts ok {
  if (!ok) throw new Error("Unqualified synthetic output");
}
function read(frame: Frame) {
  requireMatch(
    frame.finishReason === "STOP" &&
      frame.truncated === false &&
      frame.text.trim() &&
      frame.text.length <= 250000,
  );
  try {
    return JSON.parse(frame.text) as unknown;
  } catch {
    throw new Error("Invalid synthetic response");
  }
}

export function checkGuideline(
  frame: Frame,
  pinned: { version: string; text: string; patient: string },
  selected: string,
) {
  requireMatch(
    selected && selected === pinned.version && pinned.patient && pinned.text,
  );
  const report = validateGuidelineAnalysisPayload(read(frame));
  requireMatch(report);
  requireMatch(
    !getEnhancedEvidenceValidationIssues(report, {
      patient: pinned.patient,
      guideline: pinned.text,
    }).length,
  );
  // The fixture packet has no assessment of hereditary risk. Historical
  // readers tolerate incomplete bindings, but new findings must be attributable
  // to a single unambiguous section and a specific display field.
  const sections = new Map<string, string>();
  const headings = [...pinned.text.matchAll(/^#{1,6}[ \t]+(.+)$/gmu)];
  if (!headings.length) sections.set("Supplied guideline excerpt", pinned.text);
  for (const [i, h] of headings.entries()) {
    const name = h[1]?.trim();
    requireMatch(name && !sections.has(name));
    sections.set(
      name,
      pinned.text.slice(h.index + h[0].length, headings[i + 1]?.index),
    );
  }
  const assessment = report.evidenceAssessment;
  requireMatch(
    assessment?.findings.length &&
      report.holisticCare.psychosocial.familialPattern === "not_assessed",
  );
  const supported = new Set<string>();
  for (const finding of assessment.findings) {
    const citations = finding.sourceExcerpts;
    const section = finding.guidelineSections[0];
    requireMatch(
      section &&
        finding.guidelineSections.length === 1 &&
        finding.reportPaths?.length &&
        citations?.length === 2,
    );
    // This record-only exercise has no trusted interpreter. A valid pair
    // of references alone cannot license a generated clinical assertion.
    requireMatch(
      finding.statement === pinned.patient &&
        finding.reportPaths.length === 1 &&
        finding.reportPaths[0] === "$.executiveSummary" &&
        report.executiveSummary === finding.statement &&
        citations.some(
          (e) => e.sourceRef === "patient:1" && e.quote === finding.statement,
        ),
    );
    supported.add(section);
    for (const citation of citations) {
      const text =
        citation.sourceRef === "patient:1"
          ? pinned.patient
          : citation.sourceRef === "guideline:1"
            ? sections.get(section)
            : null;
      requireMatch(text?.includes(citation.quote) && citation.quote.trim());
    }
  }
  requireMatch(
    assessment.scoreRationale.guidelineSections.every((section) =>
      supported.has(section),
    ),
  );
  return sanitizeGuidelineEvidenceBindings(report);
}

const criterion = z.strictObject({
  registry: z.string().min(1),
  criterionId: z.string().min(1),
  kind: z.enum(["inclusion", "exclusion"]),
  text: z.string().min(1),
  citations: z.array(z.string().min(1)),
  state: z.enum(["met", "not_met", "unknown"]),
  outlook: z.enum(["fit", "conflict", "unknown"]),
});

export type TrialFindingProof = {
  registry: string;
  kind: RegistryCriterion["kind"];
  text: string;
  state: "met" | "not_met";
  decisions: string[];
};
// Check the fixture projection against the registry and the independently
// assessed criterion. A row is never an enrollment or site-availability claim.
export function checkTrialRows(
  frame: Frame,
  registry: {
    id: string;
    criteria: Pick<RegistryCriterion, "id" | "kind" | "text">[];
  },
  patient: Excerpt[],
  assessed: ReadonlyMap<string, TrialFindingProof> = new Map(),
) {
  const rows = z.array(criterion).min(1).parse(read(frame));
  const byId = new Map(registry.criteria.map((c) => [c.id, c]));
  requireMatch(
    registry.id.trim() &&
      !registry.id.includes("#") &&
      registry.criteria.every(
        (c) => c.id.trim() && !c.id.includes("#") && c.text.trim(),
      ) &&
      byId.size === registry.criteria.length &&
      rows.length === byId.size &&
      [...assessed.keys()].every((id) => byId.has(id)) &&
      new Set(patient.map((p) => p.decision)).size === patient.length,
  );
  for (const row of rows) {
    const source = byId.get(row.criterionId);
    requireMatch(
      source &&
        row.registry === registry.id &&
        row.text === source.text &&
        row.kind === source.kind,
    );
    byId.delete(source.id);
    const proof = assessed.get(source.id);
    requireMatch(row.state === (proof?.state ?? "unknown"));
    const citations = new Set(row.citations);
    requireMatch(
      citations.size === row.citations.length &&
        row.citations.every((id) =>
          patient.some((e) => e.decision === id && e.quote.trim()),
        ),
    );
    if (!proof) {
      requireMatch(row.outlook === "unknown" && row.citations.length === 0);
      continue;
    }
    requireMatch(
      proof.registry === row.registry &&
        proof.text === row.text &&
        proof.kind === row.kind &&
        (proof.state === "met" || proof.state === "not_met") &&
        citations.size > 0 &&
        citations.size === proof.decisions.length &&
        new Set(proof.decisions).size === citations.size &&
        proof.decisions.every((id) => citations.has(id)),
    );
    const conflict =
      source.kind === "inclusion"
        ? row.state === "not_met"
        : row.state === "met";
    requireMatch(row.outlook === (conflict ? "conflict" : "fit"));
  }
  return rows;
}

export function checkOpinion(
  frame: Frame,
  patient: Excerpt[],
  audience: "patient" | "professional",
) {
  const raw = secondOpinionSchema.parse(read(frame));
  const report = normalizeSecondOpinionPayload(raw);
  requireMatch(report?.evidenceBindings?.length);
  requireMatch(audience === "patient" || audience === "professional");
  const diagnostic = report.diagnosticCertainty;
  const review = report.treatmentReview;
  // Record-only fixture has no verified external claims.
  requireMatch(
    report.assessmentStatus !== "assessed" &&
      report.overallConfidence === "low" &&
      diagnostic.confidence === "low" &&
      diagnostic.assessment === "not_assessed" &&
      !diagnostic.differentialDiagnoses.length &&
      !diagnostic.recommendedTests.length &&
      !report.gapsIdentified.length &&
      !report.redFlags.length &&
      !report.questionsForOncologist.length &&
      !report.patientActions.length &&
      report.candidAssessment === "Professional review required." &&
      [
        diagnostic.explanation,
        diagnostic.diagnosticQuality,
        review.currentApproachAssessment,
        review.alignmentWithStandards,
      ].every((text) => text === "Not assessed") &&
      !review.alternativeOptions.length &&
      !review.clinicalTrialMatching.length &&
      !review.emergingTherapies.length,
  );
  const statements = new Set([report.executiveSummary, ...report.keyTakeaways]);
  for (const b of report.evidenceBindings) {
    requireMatch(
      b.statement === b.quote &&
        statements.has(b.statement) &&
        b.quote.trim() &&
        patient.some(
          (e) => b.sourceRef === "patient:" + e.decision && e.quote === b.quote,
        ),
    );
  }
  requireMatch(
    [...statements].every((text) =>
      report.evidenceBindings?.some((b) => b.statement === text),
    ),
  );
  return audience === "patient"
    ? patientSecondOpinionProjection(report)
    : report;
}

export async function checkBoard(
  frame: Frame,
  input: BoardPackage,
  digest: string,
) {
  const pinned = structuredClone(input);
  requireMatch((await boardDigest(pinned)) === digest);
  const extraction = mtbExtractionSchema.parse(read(frame));
  // Only facts with independently matched source spans are eligible. This
  // fixture has no verified context, dates, assay or free-form annotations.
  extraction.tumorContext = {
    tumorType: null,
    histology: null,
    stageOrGrade: null,
  };
  extraction.specimen = { type: null, collectionDate: null };
  extraction.assay = { platform: null };
  extraction.notReportedOrNotFound = [];
  extraction.sourceGaps = [];
  extraction.conflicts = [];
  return mtbResultV1Schema.parse(
    assembleMtbResult({
      sourceDigest: digest,
      sourceText: {
        "patient:pathology": pinned.pathology.quote,
        "patient:genomics": pinned.genomics.quote,
      },
      extraction,
      interpretation: null,
      bundle: null,
      groundingStatus: "partial",
      language: "en",
    }),
  );
}

export function checkSearch(
  input: unknown,
  producer: boolean,
  consumer: boolean,
) {
  const request = z
    .strictObject({
      topic: z.literal("oncology"),
      category: z.enum(["guidelines", "studies"]),
    })
    .parse(input);
  requireMatch(
    producer === true &&
      consumer === true &&
      Object.hasOwn(release.families, "deepSearch"),
  );
  return request;
}
export async function checkEducation(frame: Frame, patient: Excerpt[]) {
  const raw = read(frame);
  const { sections } = z
    .object({
      sections: z.array(
        z.object({
          id: z.string(),
          entries: z.array(z.object({ quote: z.string() })),
        }),
      ),
    })
    .parse(raw);
  requireMatch(
    sections.every((s) =>
      s.entries.every(
        (e) => e.quote.trim() && patient.some((p) => p.quote.includes(e.quote)),
      ),
    ),
  );
  const validated = await processPatientEducation({
    patientContext: patient,
    language: "en",
    generateContent: async () => JSON.stringify(raw),
  });
  return { ...validated, sections };
}
export function checkChart(frame: Frame, patient: Excerpt[]) {
  const rows = z.array(excerpt).min(1).parse(read(frame));
  requireMatch(
    rows.every(
      (r) =>
        patient.some((p) => p.decision === r.decision && p.quote === r.quote) &&
        !findClinicalDirectiveIssues(r.quote, "en").length,
    ),
  );
  return { draft: true, reviewRequired: true, rows };
}

const derivative = z.strictObject({
  artifact: z.string().min(1),
  revision: z.number().int().positive(),
  from: z.string().min(1),
  to: z.string().min(1),
  model: z.literal("fixture"),
  version: z.literal("t1"),
  at: z.iso.datetime(),
  text: z.string().trim().min(1),
  reviewed: z.literal(true),
});
export function checkTranslation(
  original: { id: string; revision: number; language: string; text: string },
  input: unknown,
) {
  const row = derivative.parse(input);
  requireMatch(
    row.artifact === original.id &&
      row.revision === original.revision &&
      row.from === original.language &&
      row.to !== row.from &&
      quantities(row.text) === quantities(original.text),
  );
  return row;
}
export function discussionLanguage(requested: string) {
  return {
    requested,
    effective: "en",
    reason: requested === "en" ? null : "trial-pdf-english-only",
  };
}
