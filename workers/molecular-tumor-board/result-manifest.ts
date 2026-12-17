import type { MtbResult } from "~/lib/analysis-report/mtb-result";
import { buildAnalysisReportManifestV2 } from "~/lib/analysis-report/normalization";

const refs = (items: { sourceRef: string }[]) => [
  ...new Set(items.map((e) => e.sourceRef.replace(/^ext:/, "external:"))),
];

export function mtbManifestFindings(result: MtbResult) {
  return [
    ...result.biomarkers.map((b) => ({
      statement: `${b.key}: ${b.value}`,
      evidenceRefs: refs(b.evidence.filter((e) => e.factId)),
      priority: "standard" as const,
      certainty: "moderate" as const,
    })),
    ...result.alterations.map((a) => ({
      statement: [a.gene, a.alteration].filter(Boolean).join(" "),
      evidenceRefs: refs(a.evidence.filter((e) => e.factId)),
      priority: "standard" as const,
      certainty: "moderate" as const,
    })),
  ]
    .filter((f) => f.evidenceRefs.length > 0)
    .slice(0, 50);
}
export function buildMtbResultManifest(
  result: MtbResult,
  input: {
    promptVersion: number;
    generatedAt: Date;
    inputSnapshotIdentity: string;
  },
) {
  return buildAnalysisReportManifestV2({
    engine: "molecular_tumor_board",
    versions: { promptVersion: input.promptVersion, schemaVersion: 2 },
    audience: "patient",
    language: result.language,
    generatedAt: input.generatedAt,
    inputSnapshotIdentity: input.inputSnapshotIdentity,
    assessmentStatus: result.summary.assessmentStatus,
    bottomLine: result.summary.plainLanguage,
    keyFindings: mtbManifestFindings(result),
    dataGaps: [
      ...result.dataGaps,
      ...result.conflicts.map(
        (c) =>
          `${c.topic}: ${c.pathologyValue ?? "—"} / ${c.genomicsValue ?? "—"}`,
      ),
    ]
      .slice(0, 50)
      .map((details) => ({
        title: details.slice(0, 500),
        details,
        priority: "standard" as const,
        evidenceRefs: [],
      })),
    discussionItems: result.discussionItems.map((d) => ({
      question: d.question,
      priority: "standard" as const,
      evidenceRefs: refs(d.evidence),
    })),
    limitations: result.limitations,
    sources: result.references.map((s) => ({
      id: s.id.replace(/^ext:/, "external:"),
      type: s.id.startsWith("patient:")
        ? ("patient" as const)
        : ("external" as const),
      title: s.title,
      url: s.url,
      freshness: "current" as const,
    })),
  });
}
