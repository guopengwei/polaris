import {
  type AnalysisReportManifestV2,
  type AnalysisReportSourceV2,
  analysisReportManifestV2Schema,
} from "./manifest";
import {
  type AnalysisReportEngine,
  type AnalysisReportVersions,
  getAnalysisReportVersions,
} from "./versioning";

const SHA256_PATTERN = /^[a-f0-9]{64}$/u;
type AnalysisReportAudienceV2 = AnalysisReportManifestV2["audience"];
type FindingInput =
  | string
  | {
      statement: string;
      priority?: AnalysisReportManifestV2["keyFindings"][number]["priority"];
      certainty?: AnalysisReportManifestV2["keyFindings"][number]["certainty"];
      evidenceRefs: readonly string[];
    };
type DataGapInput =
  | string
  | {
      title: string;
      details: string;
      priority?: AnalysisReportManifestV2["dataGaps"][number]["priority"];
      evidenceRefs: readonly string[];
    };
type DiscussionItemInput =
  | string
  | {
      question: string;
      priority?: AnalysisReportManifestV2["discussionItems"][number]["priority"];
      evidenceRefs: readonly string[];
    };

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function nonEmpty(values: readonly string[] | undefined): string[] {
  return (values ?? []).map((value) => value.trim()).filter(Boolean);
}

function nonEmptyRefs(values: readonly string[]): string[] {
  return values.map((value) => value.trim()).filter(Boolean);
}

export async function buildAnalysisReportManifestV2(input: {
  engine: AnalysisReportEngine;
  audience: AnalysisReportAudienceV2;
  language: string;
  generatedAt: Date | string;
  inputSnapshotIdentity: string;
  assessmentStatus: AnalysisReportManifestV2["assessmentStatus"];
  bottomLine: string;
  keyFindings: readonly FindingInput[];
  dataGaps?: readonly DataGapInput[];
  discussionItems?: readonly DiscussionItemInput[];
  limitations: readonly string[];
  sources: readonly AnalysisReportSourceV2[];
  versions?: AnalysisReportVersions;
}): Promise<AnalysisReportManifestV2> {
  const versions = input.versions ?? getAnalysisReportVersions(input.engine);
  const sourceIds = input.sources.map((source) => source.id);
  if (sourceIds.length === 0) {
    throw new Error("A current analysis report requires governed sources");
  }
  const identity = input.inputSnapshotIdentity.trim();
  const inputHash = SHA256_PATTERN.test(identity)
    ? identity
    : await sha256(identity);
  const findings = input.keyFindings.flatMap((finding, index) => {
    const statement =
      typeof finding === "string" ? finding.trim() : finding.statement.trim();
    if (!statement) return [];
    return [
      {
        id: `finding:${index + 1}`,
        statement,
        priority:
          typeof finding === "string"
            ? index === 0
              ? ("high" as const)
              : ("standard" as const)
            : (finding.priority ?? "standard"),
        certainty:
          typeof finding === "string"
            ? ("moderate" as const)
            : (finding.certainty ?? "unknown"),
        evidenceRefs:
          typeof finding === "string"
            ? sourceIds
            : nonEmptyRefs(finding.evidenceRefs),
      },
    ];
  });
  const bottomLine = input.bottomLine.trim();
  if (findings.length === 0 && bottomLine) {
    findings.push({
      id: "finding:1",
      statement: bottomLine,
      priority: "high",
      certainty: "moderate",
      evidenceRefs: sourceIds,
    });
  }

  return analysisReportManifestV2Schema.parse({
    schemaVersion: versions.schemaVersion,
    promptVersion: versions.promptVersion,
    engine: input.engine,
    audience: input.audience,
    language: input.language,
    generatedAt:
      input.generatedAt instanceof Date
        ? input.generatedAt.toISOString()
        : new Date(input.generatedAt).toISOString(),
    inputSnapshot: {
      sourceRef: sourceIds.find((id) => id.startsWith("patient:")),
      contentHash: inputHash,
    },
    assessmentStatus: input.assessmentStatus,
    bottomLine,
    keyFindings: findings,
    dataGaps: (input.dataGaps ?? []).flatMap((gap, index) => {
      const title = typeof gap === "string" ? gap.trim() : gap.title.trim();
      const details = typeof gap === "string" ? gap.trim() : gap.details.trim();
      return title && details
        ? [
            {
              id: `gap:${index + 1}`,
              title,
              details,
              priority:
                typeof gap === "string"
                  ? ("standard" as const)
                  : (gap.priority ?? "standard"),
              evidenceRefs:
                typeof gap === "string"
                  ? sourceIds
                  : nonEmptyRefs(gap.evidenceRefs),
            },
          ]
        : [];
    }),
    discussionItems: (input.discussionItems ?? []).flatMap((item, index) => {
      const question =
        typeof item === "string" ? item.trim() : item.question.trim();
      return question
        ? [
            {
              id: `discussion:${index + 1}`,
              question,
              priority:
                typeof item === "string"
                  ? ("standard" as const)
                  : (item.priority ?? "standard"),
              evidenceRefs:
                typeof item === "string"
                  ? sourceIds
                  : nonEmptyRefs(item.evidenceRefs),
            },
          ]
        : [];
    }),
    limitations: nonEmpty(input.limitations),
    sources: input.sources,
  });
}
