import { getWorkerDb } from "@workers/shared/database";
import {
  buildDeidentifiedResearchBrief,
  GoogleGroundedEvidenceTransformer,
  GoogleInteractionsGroundedEvidenceCollector,
  type GroundedClaimV1,
  type GroundedEvidenceBundleV1,
  GroundedEvidenceError,
  type GroundedEvidenceFailureCode,
  isGroundedEvidenceBundleV1,
} from "@workers/shared/grounded-evidence";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import type { SnapshotRecord } from "@workers/shared/patient-snapshot";
import { eq } from "drizzle-orm";
import { guidelineJobs } from "~/lib/database/schema";
import {
  type PatientSnapshotMetadata,
  parsePatientSnapshotMetadata,
} from "~/lib/documents/metadata-contracts";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import {
  performSecondOpinion,
  SECOND_OPINION_MODEL,
  type SecondOpinionClient,
  type SecondOpinionRouteContext,
} from "./shared";

export type SecondOpinionResearch = {
  status: "verified" | "partial";
  bundle?: GroundedEvidenceBundleV1;
  claims?: GroundedClaimV1[];
  failureCode?: GroundedEvidenceFailureCode;
};

// Older snapshots stored the governed stage and treatment fields only in their
// canonical rendering. Read those fields before any narrative sections.
function historicalResearchContext(summary: string | null) {
  const copy =
    getMergedDictionary(DEFAULT_LANGUAGE).common.patientContextSnapshot;
  const lines = summary?.split("\n") ?? [];
  let stage: string | null = null;
  let treatment: string | null = null;
  if (lines[0] !== copy.headings.snapshot) return { stage, protocol: [] };
  let section = "";
  for (const line of lines.slice(1)) {
    if (line.startsWith("#")) {
      if (
        ![
          copy.headings.patientDemographics,
          copy.headings.clinicalEntities,
          "## Medication Reconciliation Safety",
        ].includes(line)
      )
        break;
      section = line;
      continue;
    }
    const field =
      section === copy.headings.patientDemographics
        ? copy.profile.stage
        : section === copy.headings.clinicalEntities
          ? copy.entities.treatments
          : null;
    if (!field || !line.startsWith(`- ${field}: `)) continue;
    const value = line.slice(field.length + 4).trim();
    if (!value || value === copy.defaults.notReported) continue;
    if (section === copy.headings.patientDemographics) stage = value;
    else treatment = value;
  }
  return { stage, protocol: treatment ? [treatment] : [] };
}

function buildSecondOpinionExternalEvidencePrompt(input: {
  metadata: PatientSnapshotMetadata | null;
  summary: string | null;
  language: string;
}) {
  const brief = buildDeidentifiedResearchBrief({
    diagnosis: input.metadata?.condition?.label,
    ...(input.metadata?.researchContext ??
      historicalResearchContext(input.summary)),
  });
  return [
    "Use Google Search to find recent peer-reviewed studies on the documented tumor type, diagnostic workup and treatment plan. Prefer original studies and systematic reviews. Identify publication dates, populations, interventions, endpoints and limitations. Include relevant treatment alternatives, trials and questions for the treating team.",
    `Search as of ${new Date().toISOString().slice(0, 10)}. Mentioned therapies are research terms. Their presence in this brief does not establish current treatment.`,
    "Answer in natural text with a provider citation on every clinical statement.",
    "Describe study findings without making individual diagnoses or asserting patient facts. Do not provide treatment directives or dosing.",
    `Response language: ${input.language}.`,
    `De-identified clinical brief: ${brief}`,
  ].join("\n\n");
}

async function collectSecondOpinionResearch(
  context: SecondOpinionRouteContext,
  job: Pick<typeof guidelineJobs.$inferSelect, "id" | "payload"> | undefined,
  snapshot: SnapshotRecord,
  language: string,
  deadlineAt: number,
): Promise<SecondOpinionResearch | undefined> {
  if (context.env.GROUNDED_EVIDENCE_V1_SECOND_OPINION !== "true")
    return undefined;
  const stored = safeParseObject(job?.payload) ?? {};
  if (
    stored.recordResearchSnapshotId === snapshot.id &&
    isGroundedEvidenceBundleV1(stored.groundedEvidenceBundle)
  )
    return { status: "verified", bundle: stored.groundedEvidenceBundle };
  const apiKey = context.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");
  let bundle: GroundedEvidenceBundleV1;
  try {
    const signal = AbortSignal.timeout(Math.max(1, deadlineAt - Date.now()));
    const collector = new GoogleInteractionsGroundedEvidenceCollector({
      apiKey,
      fetch: (url, init) => fetch(url, { ...init, signal }),
    });
    bundle = await collector.collect({
      model: SECOND_OPINION_MODEL,
      prompt: buildSecondOpinionExternalEvidencePrompt({
        metadata: parsePatientSnapshotMetadata(snapshot.metadata),
        summary: snapshot.summary,
        language,
      }),
    });
  } catch (error) {
    if (!(error instanceof GroundedEvidenceError)) throw error;
    return { status: "partial", failureCode: error.code };
  }
  if (job)
    await getWorkerDb(context.env, context.executionGuard)
      .update(guidelineJobs)
      .set({
        payload: JSON.stringify({
          ...stored,
          recordResearchSnapshotId: snapshot.id,
          groundedEvidenceBundle: bundle,
        }),
        updatedAt: new Date(),
      })
      .where(eq(guidelineJobs.id, job.id));
  return { status: "verified", bundle };
}

async function classifySecondOpinionStudies(
  client: SecondOpinionClient,
  research: SecondOpinionResearch | undefined,
  deadlineAt: number,
): Promise<SecondOpinionResearch | undefined> {
  if (!research?.bundle) return research;
  const transformer = new GoogleGroundedEvidenceTransformer(client.google);
  try {
    const claims = await transformer.transform(research.bundle, {
      model: SECOND_OPINION_MODEL,
      signal: AbortSignal.timeout(Math.max(1, deadlineAt - Date.now())),
      allowedTopics: [
        "treatment_alternative",
        "trial",
        "emerging_therapy",
        "care_team_question",
      ],
    });
    return { ...research, claims };
  } catch (error) {
    if (!(error instanceof GroundedEvidenceError)) throw error;
    return { ...research, status: "partial", failureCode: error.code };
  }
}

export async function assessRecordsWithResearch(
  context: SecondOpinionRouteContext,
  client: SecondOpinionClient,
  input: {
    job?: Pick<typeof guidelineJobs.$inferSelect, "id" | "payload">;
    snapshot: SnapshotRecord;
    questions: string[];
    language: string;
    promptVersion: number;
    deadlineAt: number;
  },
) {
  const { job, snapshot, language, deadlineAt, promptVersion, questions } =
    input;
  const research = await collectSecondOpinionResearch(
    context,
    job,
    snapshot,
    language,
    deadlineAt,
  );
  const [assessment, grounding] = await Promise.all([
    performSecondOpinion(client, snapshot.summary ?? "", language, {
      studies: research?.bundle,
      questions,
      promptVersion,
      deadlineAt,
    }),
    classifySecondOpinionStudies(client, research, deadlineAt),
  ]);
  if (grounding?.status === "partial")
    context.logger.warn("Second opinion external research incomplete", {
      failureCode: grounding.failureCode,
    });
  return { assessment, grounding };
}
