import { and, asc, eq, isNull, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "~/lib/database/schema";
import {
  biomarkerResults,
  documentEntities,
  patientEvidenceReviewEvents,
  patientProfiles,
  timelineEvents,
} from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { getPatientConditionDecision } from "~/lib/services/patient-condition-decision.server";
import { acceptedSource } from "~/lib/services/patient-context-eligibility";
import { digestCanonicalJson } from "./canonical-json";
import type { PatientEvidence, PatientSnapshot } from "./contracts";

type Db = DrizzleD1Database<typeof schema>;
type ContextSnapshot = {
  id: string;
  patientId: string;
  metadata: string | null;
  generatedAt: Date;
};

interface GovernedRow {
  id: string;
  kind:
    | "condition-decision"
    | "profile"
    | "document-entity"
    | "biomarker-result"
    | "timeline-event";
  value: Record<string, unknown>;
  digest: string;
}

async function governedRow(
  id: string,
  kind: GovernedRow["kind"],
  value: Record<string, unknown>,
): Promise<GovernedRow> {
  const normalized = { ...value };
  if (normalized.reviewerAuthority == null) delete normalized.reviewerAuthority;
  return {
    id,
    kind,
    value: normalized,
    digest: await digestCanonicalJson(normalized),
  };
}

async function loadGovernedRows(db: Db, patientId: string) {
  const [profile, entities, biomarkers, events] = await Promise.all([
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
    }),
    db
      .select()
      .from(documentEntities)
      .where(
        and(
          eq(documentEntities.patientId, patientId),
          acceptedSource(
            sql`${documentEntities.documentId}`,
            sql`${documentEntities.jobId}`,
          ),
        ),
      )
      .orderBy(asc(documentEntities.id)),
    db
      .select()
      .from(biomarkerResults)
      .where(
        and(
          eq(biomarkerResults.patientId, patientId),
          or(
            isNull(biomarkerResults.documentId),
            acceptedSource(
              sql`${biomarkerResults.documentId}`,
              sql`${biomarkerResults.sourceJobId}`,
              "retainedLabSourceJobIds",
            ),
          ),
        ),
      )
      .orderBy(asc(biomarkerResults.id)),
    db
      .select()
      .from(timelineEvents)
      .where(
        and(
          eq(timelineEvents.patientId, patientId),
          or(
            isNull(timelineEvents.documentId),
            acceptedSource(
              sql`${timelineEvents.documentId}`,
              sql`${timelineEvents.sourceJobId}`,
              "retainedTimelineSourceJobIds",
            ),
          ),
        ),
      )
      .orderBy(asc(timelineEvents.id)),
  ]);
  const rows: GovernedRow[] = [];
  if (profile) {
    const value = {
      patientId: profile.patientId,
      primaryDiagnosis: profile.primaryDiagnosis,
      diagnosisStage: profile.diagnosisStage,
      updatedAt: profile.updatedAt.toISOString(),
    };
    rows.push(await governedRow(`profile:${patientId}`, "profile", value));
  }
  for (const entity of entities) {
    if (!/(diagnos|treatment|therapy|medication)/iu.test(entity.entityType)) {
      continue;
    }
    rows.push(
      await governedRow(`document-entity:${entity.id}`, "document-entity", {
        id: entity.id,
        documentId: entity.documentId,
        jobId: entity.jobId,
        entityType: entity.entityType,
        value: entity.value,
        confidence: entity.confidence,
        metadata: entity.metadata,
        updatedAt: entity.updatedAt.toISOString(),
      }),
    );
  }
  for (const biomarker of biomarkers) {
    if (biomarker.category !== "cancer_biomarker") continue;
    rows.push(
      await governedRow(
        `biomarker-result:${biomarker.id}`,
        "biomarker-result",
        {
          id: biomarker.id,
          documentId: biomarker.documentId,
          sourceJobId: biomarker.sourceJobId,
          biomarker: biomarker.biomarker,
          resultType: biomarker.resultType,
          value: biomarker.value,
          stringValue: biomarker.stringValue,
          unit: biomarker.unit,
          observedAt: biomarker.observedAt,
          observedAtSource: biomarker.observedAtSource,
          observedAtConfidence: biomarker.observedAtConfidence,
          reviewerAuthority: biomarker.reviewerAuthority,
          category: biomarker.category,
          updatedAt: biomarker.updatedAt.toISOString(),
        },
      ),
    );
  }
  for (const event of events) {
    if (!/(treatment|therapy|medication|procedure)/iu.test(event.eventType)) {
      continue;
    }
    rows.push(
      await governedRow(`timeline-event:${event.id}`, "timeline-event", {
        id: event.id,
        documentId: event.documentId,
        sourceJobId: event.sourceJobId,
        eventType: event.eventType,
        eventDate: event.eventDate,
        title: event.title,
        description: event.description,
        metadata: event.metadata,
        updatedAt: event.updatedAt.toISOString(),
      }),
    );
  }
  const decision = await getPatientConditionDecision(db, patientId);
  if (decision)
    rows.push(
      await governedRow(
        `condition-decision:${decision.id}`,
        "condition-decision",
        { ...decision, createdAt: decision.createdAt.toISOString() },
      ),
    );
  return rows.sort((left, right) => left.id.localeCompare(right.id));
}

function freeze<T>(value: T): Readonly<T> {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value as Record<string, unknown>)) {
      freeze(child);
    }
    Object.freeze(value);
  }
  return value;
}

function biomarkerKind(name: string, value: string): string {
  return /(mutation|variant|fusion|amplification|deletion|\b[A-Z]{2,8}\d{0,4}\b)/u.test(
    `${name} ${value}`,
  )
    ? "mutation"
    : "biomarker";
}

/**
 * The single Patient Snapshot interface. It hides governed row collection,
 * review application, canonical digests, freezing, and publication-time drift
 * verification behind one call.
 */
export async function constructPatientEvidenceManifest(input: {
  db: Db;
  contextSnapshot: ContextSnapshot;
  policyVersion?: "patient-evidence-manifest/2" | "patient-evidence-manifest/3";
}): Promise<{
  snapshot: PatientSnapshot;
  assertSourcesUnchanged: () => Promise<void>;
}> {
  const { db, contextSnapshot } = input;
  const policyVersion = input.policyVersion ?? "patient-evidence-manifest/2";
  const metadata = parsePatientSnapshotMetadata(contextSnapshot.metadata);
  const selectedDisease = metadata?.condition?.label.trim();
  if (!selectedDisease)
    throw new Error("patient-evidence-selected-disease-required");
  const rows = await loadGovernedRows(db, contextSnapshot.patientId);
  const reviews = await db
    .select()
    .from(patientEvidenceReviewEvents)
    .where(eq(patientEvidenceReviewEvents.patientId, contextSnapshot.patientId))
    .orderBy(
      asc(patientEvidenceReviewEvents.createdAt),
      asc(patientEvidenceReviewEvents.id),
    );
  const latestReview = new Map(
    reviews.map(
      (review) => [`${review.sourceId}:${review.evidenceId}`, review] as const,
    ),
  );
  const evidence: PatientEvidence[] = [];
  const createdAt = contextSnapshot.generatedAt.toISOString();
  const selectedSourceId = metadata?.condition?.decisionId
    ? `condition-decision:${metadata.condition.decisionId}`
    : metadata?.condition?.source === "diagnosis_entity" &&
        metadata.condition.sourceDocumentId
      ? rows.find(
          (row) =>
            row.kind === "document-entity" &&
            row.value.documentId === metadata.condition?.sourceDocumentId &&
            row.value.value === selectedDisease,
        )?.id
      : `profile:${contextSnapshot.patientId}`;

  const append = (inputFact: PatientEvidence, row: GovernedRow) => {
    let rowAuthority = row.value.reviewerAuthority;
    if (typeof row.value.metadata === "string") {
      try {
        rowAuthority = (
          JSON.parse(row.value.metadata) as { reviewerAuthority?: string }
        ).reviewerAuthority;
      } catch {
        /* Legacy metadata has no rowAuthority. */
      }
    }
    const fact: PatientEvidence =
      rowAuthority === "patient-confirmed" ||
      rowAuthority === "caregiver-confirmed" ||
      rowAuthority === "administrator-confirmed"
        ? { ...inputFact, evidenceAuthority: rowAuthority }
        : inputFact;
    const review = latestReview.get(`${row.id}:${fact.id}`);
    const applicable = review?.sourceDigest === row.digest ? review : undefined;
    const reviewed = applicable
      ? {
          eventId: applicable.id,
          decision: applicable.decision,
          reason: applicable.reason,
          reviewedAt: applicable.createdAt.toISOString(),
          reviewedBy: applicable.reviewedBy,
          reviewerAuthority:
            applicable.reviewerAuthority ?? "clinician-verified",
          ...(applicable.replacementKind
            ? { replacementKind: applicable.replacementKind }
            : {}),
          ...(applicable.replacementValue
            ? { replacementValue: applicable.replacementValue }
            : {}),
        }
      : undefined;
    const authority = applicable?.reviewerAuthority ?? "clinician-verified";
    const verified = authority === "clinician-verified";
    const confirmation =
      authority === "patient-confirmed" ||
      authority === "caregiver-confirmed" ||
      authority === "administrator-confirmed"
        ? authority
        : "clinician-verified";
    evidence.push({
      ...fact,
      sourceId: row.id,
      sourceDigest: row.digest,
      verification:
        applicable?.decision === "verify" && verified
          ? "verified"
          : "unverified",
      evidenceAuthority:
        applicable?.decision === "verify"
          ? confirmation
          : fact.evidenceAuthority,
      contradiction:
        applicable?.decision === "reject"
          ? "contradicted"
          : applicable?.decision === "correct"
            ? "superseded"
            : fact.contradiction,
      permittedUse:
        applicable?.decision === "reject" || applicable?.decision === "correct"
          ? "display-only"
          : fact.permittedUse,
      ...(reviewed ? { review: reviewed } : {}),
    });
    if (
      applicable?.decision === "correct" &&
      applicable.replacementKind &&
      applicable.replacementValue
    ) {
      evidence.push({
        ...fact,
        id: `${fact.id}:correction:${applicable.id}`,
        kind: applicable.replacementKind,
        value: applicable.replacementValue,
        verification: verified ? "verified" : "unverified",
        evidenceAuthority: confirmation,
        contradiction: "none",
        sourceId: row.id,
        sourceDigest: row.digest,
        review: reviewed,
      });
    }
  };

  const selectedRow = rows.find((row) => row.id === selectedSourceId);
  if (!selectedRow)
    throw new Error("patient-evidence-selected-source-required");
  append(
    {
      id: `selected-disease:${contextSnapshot.id}`,
      kind: "disease",
      value: selectedDisease,
      verification: "unverified",
      observedAt: createdAt,
      precision: "unknown",
      provenance: selectedRow.id,
      contradiction: "none",
      permittedUse: "trial-screening",
      evidenceAuthority: "resolved-primary-disease",
    },
    selectedRow,
  );

  const latestBiomarkerDate = new Map<string, string>();
  for (const row of rows) {
    if (row.kind !== "biomarker-result") continue;
    const key = String(row.value.biomarker).toLocaleLowerCase("en-US");
    const observedAt = String(row.value.observedAt);
    if ((latestBiomarkerDate.get(key) ?? "") < observedAt) {
      latestBiomarkerDate.set(key, observedAt);
    }
  }

  for (const row of rows) {
    if (row.kind === "profile") {
      const stage = String(row.value.diagnosisStage ?? "").trim();
      if (stage) {
        append(
          {
            id: `profile-stage:${contextSnapshot.patientId}`,
            kind: "stage",
            value: stage,
            verification: "unverified",
            observedAt: String(row.value.updatedAt),
            precision: "unknown",
            provenance: row.id,
            contradiction: "none",
            permittedUse: "trial-screening",
          },
          row,
        );
      }
      const diagnosis = String(row.value.primaryDiagnosis ?? "").trim();
      if (
        diagnosis &&
        (row.id !== selectedSourceId ||
          policyVersion === "patient-evidence-manifest/3")
      ) {
        append(
          {
            id: `profile-diagnosis:${contextSnapshot.patientId}`,
            kind: "diagnosis",
            value: diagnosis,
            verification: "unverified",
            observedAt: String(row.value.updatedAt),
            precision: "unknown",
            provenance: row.id,
            contradiction: "none",
            permittedUse:
              policyVersion === "patient-evidence-manifest/3"
                ? "eligibility-drafting"
                : "display-only",
          },
          row,
        );
      }
    } else if (row.kind === "document-entity") {
      const diagnosis = /diagnos/iu.test(String(row.value.entityType));
      if (
        row.id === selectedSourceId &&
        policyVersion !== "patient-evidence-manifest/3"
      ) {
        continue;
      }
      append(
        {
          id: `entity-fact:${String(row.value.id)}`,
          kind: diagnosis ? "diagnosis" : "treatment",
          value: String(row.value.value),
          verification: "unverified",
          observedAt: String(row.value.updatedAt),
          precision: "unknown",
          provenance: row.id,
          contradiction: "none",
          permittedUse:
            policyVersion === "patient-evidence-manifest/3"
              ? "eligibility-drafting"
              : "display-only",
        },
        row,
      );
    } else if (row.kind === "biomarker-result") {
      const rawValue =
        row.value.resultType === "qualitative"
          ? String(row.value.stringValue ?? "")
          : `${String(row.value.value ?? "")} ${String(row.value.unit ?? "")}`.trim();
      const superseded =
        (latestBiomarkerDate.get(
          String(row.value.biomarker).toLocaleLowerCase("en-US"),
        ) ?? String(row.value.observedAt)) > String(row.value.observedAt);
      append(
        {
          id: `biomarker-fact:${String(row.value.id)}`,
          kind: biomarkerKind(String(row.value.biomarker), rawValue),
          value: `${String(row.value.biomarker)}: ${rawValue}`,
          verification: "unverified",
          observedAt: String(row.value.observedAt),
          precision:
            row.value.observedAtConfidence === "high" ? "exact" : "unknown",
          provenance: row.id,
          contradiction: superseded ? "superseded" : "none",
          permittedUse: superseded ? "display-only" : "trial-screening",
          evidenceAuthority: "resolved-molecular-finding",
        },
        row,
      );
    } else if (row.kind === "timeline-event") {
      append(
        {
          id: `timeline-treatment:${String(row.value.id)}`,
          kind: "treatment",
          value: [row.value.title, row.value.description]
            .filter(Boolean)
            .join(": "),
          verification: "unverified",
          observedAt: String(row.value.eventDate),
          precision: "unknown",
          provenance: row.id,
          contradiction: "none",
          permittedUse:
            policyVersion === "patient-evidence-manifest/3"
              ? "eligibility-drafting"
              : "display-only",
        },
        row,
      );
    }
  }

  const sources = rows.map(({ id, digest }) => ({ id, digest }));
  const manifestDigest = await digestCanonicalJson({
    policyVersion,
    snapshotId: contextSnapshot.id,
    patientId: contextSnapshot.patientId,
    evidence,
    sources,
  });
  const snapshot: PatientSnapshot = {
    id: contextSnapshot.id,
    patientId: contextSnapshot.patientId,
    createdAt,
    evidence,
    metadata: {
      schemaVersion: policyVersion === "patient-evidence-manifest/3" ? 4 : 3,
      manifestPolicyVersion: policyVersion,
      manifestDigest,
      sources,
    },
  };
  return {
    snapshot: freeze(snapshot) as PatientSnapshot,
    assertSourcesUnchanged: async () => {
      const current = await loadGovernedRows(db, contextSnapshot.patientId);
      const currentSources = current.map(({ id, digest }) => ({ id, digest }));
      if (
        JSON.stringify(currentSources) !== JSON.stringify(sources) ||
        (await digestCanonicalJson({
          policyVersion,
          snapshotId: contextSnapshot.id,
          patientId: contextSnapshot.patientId,
          evidence,
          sources,
        })) !== manifestDigest
      ) {
        throw new Error("patient-evidence-source-drift");
      }
    },
  };
}
