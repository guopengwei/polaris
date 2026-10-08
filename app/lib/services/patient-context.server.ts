import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { MEDICATION_RECONCILIATION_NOT_ASSESSED_CONTEXT } from "~/lib/clinical/medication-reconciliation";
import { resolvePrimaryConditionEvidence } from "~/lib/clinical/primary-condition";
import { toSnapshotConditionEvidence } from "~/lib/clinical/resolved-condition";
import { sha256Hex } from "~/lib/crypto/hash";
import type * as schema from "~/lib/database/schema";
import {
  biomarkerResults,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientContextSnapshots,
  patientProfiles,
  patientSelfReports,
  timelineEvents,
  todo,
  user,
} from "~/lib/database/schema";
import {
  PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION,
  type PatientSnapshotMetadata,
  parsePatientSnapshotMetadata,
  serializePatientSnapshotMetadata,
} from "~/lib/documents/metadata-contracts";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { en } from "~/lib/i18n/locales/en";
import type { LanguageCode } from "~/lib/i18n/types";
import { formatDateOnly } from "~/lib/utils";
import {
  getPatientConditionDecision,
  hasArchivedPatientRecords,
  snapshotConditionFromDecision,
} from "./patient-condition-decision.server";
import {
  describeBiomarkerValue,
  formatObservedDate,
} from "./patient-context-formatters";
import {
  findPatientContextSnapshotId,
  snapshotUpdateResult,
} from "./patient-context-snapshot-result";

type PolarisDb = DrizzleD1Database<typeof schema>;

type ContextSnapshot = {
  summary: string;
  documentIds: string[];
  condition: SnapshotConditionEvidence | null;
  conditionCandidates: SnapshotConditionCandidate[];
  sourceInsights: Array<{
    documentId: string;
    documentInsightId: string;
    sourceJobId: string;
  }>;
  hash: string;
  dataHash: string;
};

type ContextQueryClient = Pick<PolarisDb, "select" | "query">;

type SnapshotMetadataRecord = Record<string, unknown> & {
  dataHash?: string;
};

type PatientProfileSnapshotData = {
  primaryDiagnosis: string | null;
  diagnosisStage: string | null;
  dateOfBirth: string | null;
  careFacility: string | null;
  oncologyLead: string | null;
};

type ContextDocumentInsight = {
  documentId: string;
  jobId: string;
  summary: string | null;
  clinicalImplications: string | null;
  updatedAt: Date | string | number | null;
  documentType: string | null;
};

type ClinicalEntitiesSnapshotData = {
  diagnoses: string[];
  diagnosisEvidence: Array<{
    label: string;
    documentId: string;
    sourceJobId: string;
  }>;
  treatments: string[];
  medications: string[];
};

type SnapshotConditionEvidence = NonNullable<
  PatientSnapshotMetadata["condition"]
>;
type SnapshotConditionCandidate = NonNullable<
  PatientSnapshotMetadata["conditionCandidates"]
>[number];

function isCanonicalConditionEvidence(
  condition: SnapshotConditionEvidence | null | undefined,
): condition is SnapshotConditionEvidence & {
  resolverVersion: 3;
  conditionFingerprint: string;
} {
  return (
    condition?.resolverVersion === 3 &&
    typeof condition.conditionFingerprint === "string" &&
    /^[a-f0-9]{64}$/u.test(condition.conditionFingerprint)
  );
}

type PatientContextData = {
  profile: PatientProfileSnapshotData | null;
  insights: ContextDocumentInsight[];
  clinicalEntities: ClinicalEntitiesSnapshotData;
  reports: Array<{
    recordedAt: Date | string | null;
    category: string | null;
    symptom: string | null;
    severity: string | null;
    notes: string | null;
  }>;
  biomarkers: (typeof biomarkerResults.$inferSelect)[];
  events: Array<{
    documentId: string | null;
    eventType: string | null;
    eventDate: string | null;
    eventDateSource: string | null;
    eventDateConfidence: string | null;
    eventDateNote: string | null;
    title: string | null;
    description: string | null;
  }>;
  todos: Array<{
    title: string | null;
    category: string | null;
    priority: string | null;
    dueDate: Date | string | null;
    completed: number | boolean | null;
  }>;
};

type PatientContextOptions = {
  logger?: {
    info?: (message: string, meta?: Record<string, unknown>) => void;
    warn?: (message: string, meta?: Record<string, unknown>) => void;
  };
  language?: LanguageCode;
};

/**
 * Updates the patient context snapshot by aggregating recent documents and self-reports.
 * This snapshot is used for AI-powered guideline recommendations.
 *
 * Called when:
 * - Documents are uploaded
 * - Self-reports are created/updated
 * - Timeline events are created/updated
 * - Biomarkers are created/updated
 * - Patient profile fields are updated
 *
 * Does NOT trigger automatic guideline analysis.
 */
export async function updatePatientContextSnapshot(
  db: PolarisDb,
  patientId: string,
  options?: PatientContextOptions,
): Promise<{ hash: string; updated: boolean; snapshotId: string | null }> {
  const logger = options?.logger;

  const context = await buildPatientContext(db, patientId, options);
  if (!context) {
    logger?.info?.(
      "Skipping context snapshot update; no patient data available",
      { patientId },
    );
    return snapshotUpdateResult("", false, null);
  }

  // Check if snapshot already exists with same hash
  const existing = await db
    .select({
      id: patientContextSnapshots.id,
      metadata: patientContextSnapshots.metadata,
    })
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, context.hash),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    const existingSnapshot = existing[0];
    if (!existingSnapshot) {
      return snapshotUpdateResult(context.hash, false, null);
    }
    logger?.info?.("Patient context snapshot already up to date", {
      patientId,
      hash: context.hash,
    });
    return snapshotUpdateResult(context.hash, false, existingSnapshot.id);
  }

  const now = new Date();
  await upsertContextSnapshot(db, patientId, context, now);

  logger?.info?.("Patient context snapshot updated", {
    patientId,
    hash: context.hash,
    documentCount: context.documentIds.length,
  });

  const snapshotId = await findPatientContextSnapshotId(
    db,
    patientId,
    context.hash,
  );
  return snapshotUpdateResult(context.hash, true, snapshotId);
}

export async function ensureLatestSnapshot(
  db: PolarisDb,
  patientId: string,
  options?: PatientContextOptions,
): Promise<typeof patientContextSnapshots.$inferSelect | null> {
  const logger = options?.logger;

  // Build current context (includes all data types)
  const context = await buildPatientContext(db, patientId, options);
  if (!context) {
    logger?.info?.("No patient data available for snapshot", { patientId });
    return null;
  }

  // Check if snapshot with this hash already exists
  const existing = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, context.hash),
      ),
    )
    .limit(1);

  if (existing.length > 0 && existing[0]) {
    let existingSnapshot = existing[0];
    const existingMetadata = parsePatientSnapshotMetadata(
      existingSnapshot.metadata,
    );
    const existingCondition = existingMetadata?.condition;
    const needsCondition =
      !isCanonicalConditionEvidence(existingCondition) &&
      (isCanonicalConditionEvidence(context.condition) ||
        existingCondition !== undefined);
    const needsCandidates =
      context.conditionCandidates.length > 1 &&
      !existingMetadata?.conditionCandidates?.length;
    const needsSchemaUpgrade =
      existingSnapshot.schemaVersion !==
        PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION ||
      existingMetadata?.schemaVersion !==
        PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION;
    if (needsCondition || needsCandidates || needsSchemaUpgrade) {
      const metadata = buildSnapshotMetadata(
        existingSnapshot.metadata,
        context.dataHash,
        context.documentIds,
        isCanonicalConditionEvidence(existingCondition)
          ? existingCondition
          : context.condition,
        existingMetadata?.conditionCandidates ?? context.conditionCandidates,
        context.sourceInsights,
      );
      await db
        .update(patientContextSnapshots)
        .set({
          metadata,
          schemaVersion: PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION,
        })
        .where(
          and(
            eq(patientContextSnapshots.id, existingSnapshot.id),
            existingSnapshot.metadata === null
              ? isNull(patientContextSnapshots.metadata)
              : eq(patientContextSnapshots.metadata, existingSnapshot.metadata),
          ),
        );
      const [canonicalSnapshot] = await db
        .select()
        .from(patientContextSnapshots)
        .where(eq(patientContextSnapshots.id, existingSnapshot.id))
        .limit(1);
      existingSnapshot = canonicalSnapshot ?? existingSnapshot;
    }
    logger?.info?.("Using existing snapshot (hash unchanged)", {
      patientId,
      hash: context.hash,
    });
    return existingSnapshot;
  }

  // Hash changed or no snapshot exists - create new one
  const now = new Date();
  const snapshotId = crypto.randomUUID();
  const metadata = buildSnapshotMetadata(
    null,
    context.dataHash,
    context.documentIds,
    context.condition,
    context.conditionCandidates,
    context.sourceInsights,
  );

  await db
    .insert(patientContextSnapshots)
    .values({
      id: snapshotId,
      patientId,
      snapshotLevel: "patient",
      schemaVersion: PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION,
      summary: context.summary,
      documentIds: JSON.stringify(context.documentIds),
      documentCount: context.documentIds.length,
      inputHash: context.hash,
      metadata,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    })
    .onConflictDoNothing({
      target: [
        patientContextSnapshots.patientId,
        patientContextSnapshots.snapshotLevel,
        patientContextSnapshots.inputHash,
      ],
    });

  logger?.info?.("Created new snapshot (content changed)", {
    patientId,
    hash: context.hash,
    documentCount: context.documentIds.length,
  });

  // Fetch and return the canonical snapshot, including one created by a race.
  const [snapshot] = await db
    .select()
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, context.hash),
      ),
    )
    .limit(1);

  return snapshot ?? null;
}

async function buildPatientContext(
  db: PolarisDb,
  patientId: string,
  options?: PatientContextOptions,
): Promise<ContextSnapshot | null> {
  // Use non-transactional fetch (Cloudflare basic plan doesn't support transactions)
  const contextData = await fetchPatientContextData(db, patientId);
  const {
    profile,
    insights,
    clinicalEntities,
    reports,
    biomarkers,
    events,
    todos,
  } = contextData;

  const language = await resolveSnapshotLanguage(
    db,
    patientId,
    options?.language,
  );
  const copy = getMergedDictionary(language).common.patientContextSnapshot;

  const summarySections: string[] = [copy.headings.snapshot, ""];
  const dataSummarySections: string[] = [copy.headings.snapshot, ""];
  const documentIds: string[] = [];
  let hasContent = false;

  const appendSection = (
    section: string[] | null | undefined,
    options: { includeInData?: boolean } = {},
  ) => {
    if (section && section.length > 0) {
      summarySections.push(...section);
      if (options.includeInData !== false) {
        dataSummarySections.push(...section);
      }
      hasContent = true;
    }
  };

  const uniqueInsights = dedupeInsightsByDocument(insights, 25);
  const sourceInsights = uniqueInsights.map((insight) => ({
    documentId: insight.documentId,
    documentInsightId: insight.jobId,
    sourceJobId: insight.jobId,
  }));
  appendSection(buildProfileSection(profile, copy));
  appendSection(buildEntitiesSection(clinicalEntities, copy));
  appendSection(buildDocumentSummarySection(uniqueInsights, documentIds, copy));
  appendSection(buildSelfReportSection(reports, copy));
  appendSection(buildLabResultSection(biomarkers, copy));
  appendSection(buildTimelineSection(events, copy));
  appendSection(buildTodoSection(todos, copy));

  const explicitDecision = await getPatientConditionDecision(db, patientId);
  if (explicitDecision) {
    appendSection([copy.headings.snapshot, explicitDecision.label]);
  }

  if (!hasContent && !(await hasArchivedPatientRecords(db, patientId))) {
    return null;
  }

  appendSection(buildMedicationReconciliationSection());

  const rawSummary = summarySections.join("\n").trim();
  const rawDataSummary = dataSummarySections.join("\n").trim();

  // Smart truncation with 24k char budget
  const summary = smartTruncateSummary(rawSummary, 24_000);
  const conditionResolution = resolvePrimaryConditionEvidence({
    profileCondition: sanitizeMarkdownText(profile?.primaryDiagnosis),
    evidence: clinicalEntities.diagnosisEvidence,
  });
  let condition =
    conditionResolution.status === "resolved"
      ? await toSnapshotConditionEvidence(conditionResolution.selection)
      : null;

  if (explicitDecision)
    condition = await snapshotConditionFromDecision(explicitDecision);

  const hash = await sha256Hex(
    JSON.stringify({
      schemaVersion: PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION,
      summary: rawSummary,
      sourceInsights,
      condition,
      conditionCandidates:
        !explicitDecision && conditionResolution.status === "ambiguous"
          ? conditionResolution.candidates
          : [],
    }),
  );
  const dataHash = await sha256Hex(
    JSON.stringify({
      schemaVersion: PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION,
      summary: rawDataSummary,
      sourceInsights,
    }),
  );
  return {
    summary,
    documentIds,
    condition,
    conditionCandidates:
      !explicitDecision && conditionResolution.status === "ambiguous"
        ? conditionResolution.candidates.map((candidate) => ({
            label: candidate.label,
            sourceDocumentId: candidate.documentId,
            sourceJobId: candidate.sourceJobId,
          }))
        : [],
    sourceInsights,
    hash,
    dataHash,
  };
}

function smartTruncateSummary(text: string, maxChars: number): string {
  if (text.length <= maxChars) {
    return text;
  }

  // Find the last complete section that fits within the budget
  const lines = text.split("\n");
  let accumulated = "";
  let lastSectionEnd = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;

    const testLength = accumulated.length + line.length + 1; // +1 for newline

    if (testLength > maxChars) {
      break;
    }

    accumulated += (accumulated ? "\n" : "") + line;

    // Track section boundaries (markdown headers or empty lines after tables)
    const prevLine = i > 0 ? lines[i - 1] : null;
    if (line.startsWith("##") || (line === "" && prevLine?.startsWith("|"))) {
      lastSectionEnd = accumulated.length;
    }
  }

  // Truncate at last complete section if we found one, otherwise hard truncate
  return lastSectionEnd > 0
    ? accumulated.slice(0, lastSectionEnd)
    : accumulated;
}

type PatientContextSnapshotCopy = typeof en.common.patientContextSnapshot;

async function resolveSnapshotLanguage(
  db: PolarisDb,
  patientId: string,
  overrideLanguage?: LanguageCode,
): Promise<LanguageCode> {
  if (overrideLanguage) {
    return overrideLanguage;
  }

  const account = await db.query.user.findFirst({
    where: eq(user.id, patientId),
    columns: { preferredLanguage: true },
  });
  const accountLanguage = account?.preferredLanguage;
  if (accountLanguage && isLanguageCode(accountLanguage)) {
    return accountLanguage;
  }

  const profile = await db.query.patientProfiles.findFirst({
    where: eq(patientProfiles.patientId, patientId),
    columns: { preferredLanguage: true },
  });

  const storedLanguage = profile?.preferredLanguage;
  if (storedLanguage && isLanguageCode(storedLanguage)) {
    return storedLanguage;
  }

  return DEFAULT_LANGUAGE;
}

async function fetchPatientContextData(
  client: ContextQueryClient,
  patientId: string,
): Promise<PatientContextData> {
  const [
    rawInsights,
    rawEntities,
    latestJobs,
    documentRows,
    profile,
    reports,
    biomarkerRows,
    events,
    todos,
  ] = await Promise.all([
    client
      .select({
        documentId: documentInsights.documentId,
        jobId: documentInsights.jobId,
        summary: documentInsights.summary,
        clinicalImplications: documentInsights.clinicalImplications,
        insightMetadata: documentInsights.insightMetadata,
        updatedAt: documentInsights.updatedAt,
      })
      .from(documentInsights)
      .where(eq(documentInsights.patientId, patientId))
      .orderBy(desc(documentInsights.updatedAt))
      .limit(50),
    client
      .select({
        documentId: documentEntities.documentId,
        jobId: documentEntities.jobId,
        entityType: documentEntities.entityType,
        value: documentEntities.value,
        updatedAt: documentEntities.updatedAt,
      })
      .from(documentEntities)
      .where(eq(documentEntities.patientId, patientId))
      .orderBy(desc(documentEntities.updatedAt))
      .limit(500),
    client
      .select({
        documentId: documentProcessingJobs.documentId,
        jobId: documentProcessingJobs.id,
        queuedAt: documentProcessingJobs.queuedAt,
      })
      .from(documentProcessingJobs)
      .where(eq(documentProcessingJobs.patientId, patientId))
      .orderBy(desc(documentProcessingJobs.queuedAt)),
    client
      .select({
        id: documents.id,
        status: documents.status,
        documentType: documents.documentType,
      })
      .from(documents)
      .where(eq(documents.patientId, patientId)),
    client.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
      columns: {
        primaryDiagnosis: true,
        diagnosisStage: true,
        dateOfBirth: true,
        careFacility: true,
        oncologyLead: true,
      },
    }),
    client
      .select({
        recordedAt: patientSelfReports.recordedAt,
        category: patientSelfReports.category,
        symptom: patientSelfReports.symptom,
        severity: patientSelfReports.severity,
        notes: patientSelfReports.notes,
      })
      .from(patientSelfReports)
      .where(eq(patientSelfReports.patientId, patientId))
      .orderBy(
        desc(patientSelfReports.recordedAt),
        desc(patientSelfReports.createdAt),
      )
      .limit(25),
    client.query.biomarkerResults.findMany({
      where: eq(biomarkerResults.patientId, patientId),
      orderBy: (result, { asc: orderAsc, desc: orderDesc }) => [
        orderAsc(sql<number>`
          CASE
            WHEN ${result.observedAtSource} = 'upload_date'
              AND ${result.observedAtConfidence} = 'low'
            THEN 1
            ELSE 0
          END
        `),
        orderDesc(result.observedAt),
        orderDesc(result.createdAt),
      ],
      limit: 50,
    }),
    client
      .select({
        documentId: timelineEvents.documentId,
        eventType: timelineEvents.eventType,
        eventDate: timelineEvents.eventDate,
        eventDateSource: timelineEvents.eventDateSource,
        eventDateConfidence: timelineEvents.eventDateConfidence,
        eventDateNote: timelineEvents.eventDateNote,
        title: timelineEvents.title,
        description: timelineEvents.description,
      })
      .from(timelineEvents)
      .where(eq(timelineEvents.patientId, patientId))
      .orderBy(
        asc(sql<number>`
          CASE
            WHEN ${timelineEvents.eventDateSource} = 'upload_date'
              AND ${timelineEvents.eventDateConfidence} = 'low'
            THEN 1
            ELSE 0
          END
        `),
        desc(timelineEvents.eventDate),
        desc(timelineEvents.createdAt),
      )
      .limit(25),
    client
      .select({
        title: todo.title,
        category: todo.category,
        priority: todo.priority,
        dueDate: todo.dueDate,
        completed: todo.completed,
      })
      .from(todo)
      .where(and(eq(todo.patientId, patientId), isNull(todo.deletedAt)))
      .orderBy(desc(todo.updatedAt))
      .limit(25),
  ]);

  const latestJobByDocument = new Map<string, string>();
  for (const job of latestJobs) {
    if (!latestJobByDocument.has(job.documentId)) {
      latestJobByDocument.set(job.documentId, job.jobId);
    }
  }

  const documentMap = new Map(documentRows.map((row) => [row.id, row]));

  const latestReadyInsights = rawInsights.filter((insight) => {
    const document = documentMap.get(insight.documentId);
    if (document?.status !== "ready") return false;
    const latestJobId = latestJobByDocument.get(insight.documentId);
    if (latestJobId && latestJobId !== insight.jobId) return false;
    return true;
  });
  const latestReadyInsightJobIds = new Set(
    latestReadyInsights.map((insight) => insight.jobId),
  );
  const latestReadyInsightDocumentIds = new Set(
    latestReadyInsights.map((insight) => insight.documentId),
  );
  const insights = latestReadyInsights
    .map((insight) => ({
      documentId: insight.documentId,
      jobId: insight.jobId,
      summary: insight.summary,
      clinicalImplications: resolveClinicalImplications(
        insight.clinicalImplications,
        insight.insightMetadata,
      ),
      updatedAt: insight.updatedAt,
      documentType: documentMap.get(insight.documentId)?.documentType ?? null,
    }))
    .slice(0, 25);

  return {
    profile: profile ?? null,
    insights,
    clinicalEntities: aggregateClinicalEntities(
      rawEntities,
      latestJobByDocument,
      documentMap,
      latestReadyInsightJobIds,
    ),
    reports,
    biomarkers: dedupeBiomarkersByName(
      biomarkerRows.filter(
        (row) =>
          !row.documentId || latestReadyInsightDocumentIds.has(row.documentId),
      ),
    ),
    events: events.filter(
      (event) =>
        !event.documentId ||
        latestReadyInsightDocumentIds.has(event.documentId),
    ),
    todos,
  };
}

function aggregateClinicalEntities(
  rows: Array<{
    documentId: string;
    jobId: string;
    entityType: string;
    value: string;
  }>,
  latestJobByDocument: Map<string, string>,
  documentMap: Map<
    string,
    {
      status: string;
    }
  >,
  latestReadyInsightJobIds: Set<string>,
): ClinicalEntitiesSnapshotData {
  const buckets = {
    diagnosis: [] as string[],
    diagnosisEvidence: [] as ClinicalEntitiesSnapshotData["diagnosisEvidence"],
    treatment: [] as string[],
    medication: [] as string[],
  };
  const seenByType = {
    diagnosis: new Set<string>(),
    treatment: new Set<string>(),
    medication: new Set<string>(),
  };

  for (const row of rows) {
    if (!latestReadyInsightJobIds.has(row.jobId)) continue;
    const document = documentMap.get(row.documentId);
    if (document?.status !== "ready") continue;
    const latestJobId = latestJobByDocument.get(row.documentId);
    if (latestJobId && latestJobId !== row.jobId) continue;
    if (
      row.entityType !== "diagnosis" &&
      row.entityType !== "treatment" &&
      row.entityType !== "medication"
    ) {
      continue;
    }

    // The current entity representation is only a free-form string. It cannot
    // establish active status, dose, route, frequency, source freshness, or a
    // reconciled list, so it must never enter high-risk clinical context.
    if (row.entityType === "medication") continue;

    const normalizedValue = sanitizeMarkdownText(row.value);
    if (!normalizedValue) continue;
    const dedupeKey = normalizedValue.toLocaleLowerCase("en-US");
    if (seenByType[row.entityType].has(dedupeKey)) continue;
    seenByType[row.entityType].add(dedupeKey);
    buckets[row.entityType].push(normalizedValue);
    if (row.entityType === "diagnosis") {
      buckets.diagnosisEvidence.push({
        label: normalizedValue,
        documentId: row.documentId,
        sourceJobId: row.jobId,
      });
    }
  }

  return {
    diagnoses: buckets.diagnosis.slice(0, 30),
    diagnosisEvidence: buckets.diagnosisEvidence.slice(0, 30),
    treatments: buckets.treatment.slice(0, 30),
    medications: [],
  };
}

function dedupeBiomarkersByName(
  rows: (typeof biomarkerResults.$inferSelect)[],
): (typeof biomarkerResults.$inferSelect)[] {
  const MAX_READINGS_PER_BIOMARKER = 3;
  const MAX_TOTAL_ROWS = 80;

  const byName = new Map<string, (typeof biomarkerResults.$inferSelect)[]>();

  // Group by biomarker name (case-insensitive)
  for (const row of rows) {
    const key = sanitizeMarkdownText(row.biomarker).toLocaleLowerCase("en-US");
    if (!key) continue;

    if (!byName.has(key)) {
      byName.set(key, []);
    }
    byName.get(key)?.push(row);
  }

  // Take up to 3 most recent readings per biomarker
  const deduped: (typeof biomarkerResults.$inferSelect)[] = [];
  for (const readings of byName.values()) {
    const recent = readings.slice(0, MAX_READINGS_PER_BIOMARKER);
    deduped.push(...recent);
    if (deduped.length >= MAX_TOTAL_ROWS) break;
  }

  return deduped.slice(0, MAX_TOTAL_ROWS);
}

async function upsertContextSnapshot(
  db: PolarisDb,
  patientId: string,
  context: ContextSnapshot,
  timestamp: Date,
): Promise<void> {
  const metadata = buildSnapshotMetadata(
    null,
    context.dataHash,
    context.documentIds,
    context.condition,
    context.conditionCandidates,
    context.sourceInsights,
  );
  await db
    .insert(patientContextSnapshots)
    .values({
      id: crypto.randomUUID(),
      patientId,
      snapshotLevel: "patient",
      schemaVersion: PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION,
      summary: context.summary,
      documentIds: JSON.stringify(context.documentIds),
      documentCount: context.documentIds.length,
      inputHash: context.hash,
      metadata,
      tokenCount: null,
      generatedAt: timestamp,
      lastAccessedAt: timestamp,
      createdAt: timestamp,
    })
    .onConflictDoNothing();
}

function parseSnapshotMetadata(
  metadata: string | null,
): SnapshotMetadataRecord | null {
  return parsePatientSnapshotMetadata(metadata);
}

export function getSnapshotDataHash(metadata: string | null): string | null {
  const parsed = parseSnapshotMetadata(metadata);
  if (!parsed) return null;
  return typeof parsed.dataHash === "string" ? parsed.dataHash : null;
}

function buildSnapshotMetadata(
  metadata: string | null,
  dataHash: string,
  documentIds: string[],
  condition: SnapshotConditionEvidence | null,
  conditionCandidates: SnapshotConditionCandidate[],
  sourceInsights: ContextSnapshot["sourceInsights"],
): string {
  const parsed = parseSnapshotMetadata(metadata) ?? {};
  return serializePatientSnapshotMetadata({
    ...parsed,
    dataHash,
    documentIds,
    condition: condition ?? undefined,
    conditionCandidates:
      conditionCandidates.length > 0 ? conditionCandidates : undefined,
    sourceInsights,
  });
}

function formatClinicalDateForContext(
  value: string | null,
  source: string | null | undefined,
  confidence: string | null | undefined,
  copy: PatientContextSnapshotCopy,
): string {
  const storedDate = formatObservedDate(value, copy.defaults.unknownDate);
  if (source === "upload_date" && confidence === "low") {
    return formatTranslation(copy.defaults.lowConfidenceUploadDateTemplate, {
      date: storedDate,
    });
  }
  return storedDate;
}

function dedupeInsightsByDocument(
  records: ContextDocumentInsight[],
  limit: number,
): ContextDocumentInsight[] {
  const seen = new Set<string>();
  const result: ContextDocumentInsight[] = [];
  for (const record of records) {
    if (seen.has(record.documentId)) continue;
    seen.add(record.documentId);
    result.push(record);
    if (result.length >= limit) break;
  }
  return result;
}

function buildProfileSection(
  profile: PatientProfileSnapshotData | null,
  copy: PatientContextSnapshotCopy,
): string[] | null {
  if (!profile) {
    return null;
  }

  const fields = [
    {
      label: copy.profile.primaryDiagnosis,
      value: profile.primaryDiagnosis,
    },
    {
      label: copy.profile.stage,
      value: profile.diagnosisStage,
    },
    {
      label: copy.profile.dateOfBirth,
      value: formatDateOnly(profile.dateOfBirth),
    },
    {
      label: copy.profile.careFacility,
      value: profile.careFacility,
    },
    {
      label: copy.profile.oncologyLead,
      value: profile.oncologyLead,
    },
  ];

  const hasValue = fields.some((field) => sanitizeMarkdownText(field.value));
  if (!hasValue) {
    return null;
  }

  return [
    copy.headings.patientDemographics,
    ...fields.map((field) => {
      const value =
        sanitizeMarkdownText(field.value) || copy.defaults.notReported;
      return `- ${sanitizeMarkdownText(field.label)}: ${value}`;
    }),
    "",
  ];
}

function buildEntitiesSection(
  entities: ClinicalEntitiesSnapshotData,
  copy: PatientContextSnapshotCopy,
): string[] | null {
  const hasContent =
    entities.diagnoses.length > 0 || entities.treatments.length > 0;

  if (!hasContent) {
    return null;
  }

  const renderValues = (values: string[]) =>
    values.length > 0
      ? values.map((value) => sanitizeMarkdownText(value)).join(", ")
      : copy.defaults.notReported;

  return [
    copy.headings.clinicalEntities,
    `- ${copy.entities.diagnoses}: ${renderValues(entities.diagnoses)}`,
    `- ${copy.entities.treatments}: ${renderValues(entities.treatments)}`,
    "",
  ];
}

function buildMedicationReconciliationSection(): string[] {
  return [
    "## Medication Reconciliation Safety",
    `- ${MEDICATION_RECONCILIATION_NOT_ASSESSED_CONTEXT}`,
    "",
  ];
}

function formatBiomarkerRange(
  row: typeof biomarkerResults.$inferSelect,
  notReported: string,
): string {
  const hasMin =
    typeof row.referenceMin === "number" && Number.isFinite(row.referenceMin);
  const hasMax =
    typeof row.referenceMax === "number" && Number.isFinite(row.referenceMax);
  if (!hasMin && !hasMax) {
    return notReported;
  }
  const unit = row.unit?.trim() ? ` ${row.unit.trim()}` : "";
  if (hasMin && hasMax) {
    return `${row.referenceMin}-${row.referenceMax}${unit}`;
  }
  if (hasMin) {
    return `>= ${row.referenceMin}${unit}`;
  }
  return `<= ${row.referenceMax}${unit}`;
}

function resolveClinicalImplications(
  columnValue: string | null,
  metadata: string | null,
): string | null {
  const direct = normalizeClinicalImplications(columnValue);
  if (direct) {
    return direct;
  }
  if (!metadata) {
    return null;
  }
  try {
    const parsed = JSON.parse(metadata) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const value = (parsed as Record<string, unknown>).clinicalImplications;
    return normalizeClinicalImplications(
      typeof value === "string" ? value : null,
    );
  } catch {
    return null;
  }
}

function normalizeClinicalImplications(value: string | null): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim();
  if (!normalized) {
    return null;
  }
  return normalized.slice(0, 10_000);
}

function buildDocumentSummarySection(
  insights: ContextDocumentInsight[],
  documentIds: string[],
  copy: PatientContextSnapshotCopy,
): string[] | null {
  const lines: string[] = [];
  insights.forEach((insight, index) => {
    const baseSummary =
      insight.summary && insight.summary.trim().length > 0
        ? insight.summary
        : formatTranslation(copy.documentSummaryUnavailableTemplate, {
            id: insight.documentId.slice(0, 8),
          });
    const normalizedSummary = truncateForSnapshot(
      sanitizeMarkdownText(baseSummary),
      600,
    );
    const normalizedType = sanitizeMarkdownText(insight.documentType);
    const typePrefix = normalizedType ? `[${normalizedType}] ` : "";
    const updatedAt = formatSnapshotDate(insight.updatedAt);
    const metadata = updatedAt
      ? formatTranslation(copy.updatedTemplate, { date: updatedAt })
      : "";
    lines.push(`${index + 1}. ${typePrefix}${normalizedSummary}${metadata}`);
    if (insight.clinicalImplications) {
      const implications = truncateForSnapshot(
        sanitizeMarkdownText(insight.clinicalImplications),
        300,
      );
      lines.push(`   - ${copy.labels.clinicalImplications}: ${implications}`);
    }
    documentIds.push(insight.documentId);
  });
  if (lines.length === 0) {
    return null;
  }
  return [copy.headings.documentSummaries, ...lines, ""];
}

function buildSelfReportSection(
  reports: Array<{
    recordedAt: Date | string | null;
    category: string | null;
    symptom: string | null;
    severity: string | null;
    notes: string | null;
  }>,
  copy: PatientContextSnapshotCopy,
): string[] | null {
  if (reports.length === 0) {
    return null;
  }
  const rows = reports.map((report) => [
    formatSnapshotDate(report.recordedAt) ?? copy.defaults.unknown,
    sanitizeMarkdownText(report.category ?? copy.defaults.symptomCategory),
    sanitizeMarkdownText(report.symptom),
    sanitizeMarkdownText(report.severity),
    truncateForSnapshot(sanitizeMarkdownText(report.notes)),
  ]);
  return [
    copy.headings.selfReports,
    ...buildMarkdownTable(
      [
        copy.tables.selfReports.headers.date,
        copy.tables.selfReports.headers.category,
        copy.tables.selfReports.headers.symptom,
        copy.tables.selfReports.headers.severity,
        copy.tables.selfReports.headers.notes,
      ],
      rows,
      { emptyCellFallback: copy.defaults.dash },
    ),
    "",
  ];
}

function parseLabResultReasons(value: string | null): string {
  if (!value) return "";
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed)
      ? parsed.map((entry) => String(entry)).join(", ")
      : "";
  } catch {
    return "";
  }
}

function buildLabResultSection(
  labResults: (typeof biomarkerResults.$inferSelect)[],
  copy: PatientContextSnapshotCopy,
): string[] | null {
  if (labResults.length === 0) {
    return null;
  }
  const rows = labResults.map((result) => [
    sanitizeMarkdownText(result.biomarker ?? copy.defaults.unknownBiomarker),
    sanitizeMarkdownText(
      describeBiomarkerValue(result, copy.defaults.notReported),
    ),
    sanitizeMarkdownText(
      formatBiomarkerRange(result, copy.defaults.notReported),
    ),
    sanitizeMarkdownText(result.category ?? copy.defaults.other),
    sanitizeMarkdownText(parseLabResultReasons(result.relevanceReasons)),
    result.isFlagged ? copy.defaults.yes : copy.defaults.no,
    formatClinicalDateForContext(
      result.observedAt,
      result.observedAtSource,
      result.observedAtConfidence,
      copy,
    ),
  ]);
  return [
    copy.headings.labResults ?? copy.headings.biomarkers,
    ...buildMarkdownTable(
      [
        copy.tables.labResults?.headers.test ??
          copy.tables.biomarkers.headers.biomarker,
        copy.tables.labResults?.headers.value ??
          copy.tables.biomarkers.headers.value,
        copy.tables.labResults?.headers.range ??
          copy.tables.biomarkers.headers.range,
        copy.tables.labResults?.headers.category ?? "Category",
        copy.tables.labResults?.headers.relevance ?? "Relevance",
        copy.tables.labResults?.headers.flagged ??
          copy.tables.biomarkers.headers.flagged,
        copy.tables.labResults?.headers.observed ??
          copy.tables.biomarkers.headers.observed,
      ],
      rows,
      { emptyCellFallback: copy.defaults.dash },
    ),
    "",
  ];
}

function buildTimelineSection(
  events: Array<{
    eventType: string | null;
    eventDate: string | null;
    eventDateSource: string | null;
    eventDateConfidence: string | null;
    eventDateNote: string | null;
    title: string | null;
    description: string | null;
  }>,
  copy: PatientContextSnapshotCopy,
): string[] | null {
  if (events.length === 0) {
    return null;
  }
  const rows = events.map((event) => [
    formatClinicalDateForContext(
      event.eventDate,
      event.eventDateSource,
      event.eventDateConfidence,
      copy,
    ),
    sanitizeMarkdownText(event.eventType ?? copy.defaults.eventType),
    sanitizeMarkdownText(event.title ?? copy.defaults.untitledEvent),
    truncateForSnapshot(sanitizeMarkdownText(event.description)),
  ]);
  return [
    copy.headings.timeline,
    ...buildMarkdownTable(
      [
        copy.tables.timeline.headers.date,
        copy.tables.timeline.headers.type,
        copy.tables.timeline.headers.title,
        copy.tables.timeline.headers.description,
      ],
      rows,
      { emptyCellFallback: copy.defaults.dash },
    ),
    "",
  ];
}

function buildTodoSection(
  todos: Array<{
    title: string | null;
    category: string | null;
    priority: string | null;
    dueDate: Date | string | null;
    completed: number | boolean | null;
  }>,
  copy: PatientContextSnapshotCopy,
): string[] | null {
  if (todos.length === 0) {
    return null;
  }
  const rows = todos.map((task) => [
    task.completed ? copy.defaults.done : copy.defaults.open,
    sanitizeMarkdownText(task.category ?? copy.defaults.other),
    sanitizeMarkdownText(task.priority ?? copy.defaults.normalPriority),
    sanitizeMarkdownText(task.title ?? copy.defaults.untitledTask),
    formatSnapshotDate(task.dueDate) ?? copy.defaults.dash,
  ]);
  return [
    copy.headings.careTasks,
    ...buildMarkdownTable(
      [
        copy.tables.careTasks.headers.status,
        copy.tables.careTasks.headers.category,
        copy.tables.careTasks.headers.priority,
        copy.tables.careTasks.headers.title,
        copy.tables.careTasks.headers.due,
      ],
      rows,
      { emptyCellFallback: copy.defaults.dash },
    ),
    "",
  ];
}

function buildMarkdownTable(
  headers: string[],
  rows: string[][],
  options?: { emptyCellFallback?: string },
): string[] {
  if (rows.length === 0) {
    return [];
  }
  const emptyCellFallback =
    options?.emptyCellFallback ??
    en.common.patientContextSnapshot.defaults.dash;
  const normalizedHeaders = headers.map((header) =>
    sanitizeMarkdownText(header),
  );
  const tableLines = [
    `| ${normalizedHeaders.join(" | ")} |`,
    `| ${normalizedHeaders.map(() => "---").join(" | ")} |`,
  ];
  rows.forEach((row) => {
    const normalizedRow = row.map(
      (cell) => sanitizeMarkdownText(cell ?? "") || emptyCellFallback,
    );
    tableLines.push(`| ${normalizedRow.join(" | ")} |`);
  });
  return tableLines;
}

function sanitizeMarkdownText(value: string | null | undefined): string {
  if (!value) {
    return "";
  }
  return value
    .replace(/\r?\n/g, " ")
    .replace(/\|/g, "/")
    .replace(/\s+/g, " ")
    .trim();
}

function formatSnapshotDate(
  value: Date | string | number | null,
): string | null {
  if (value == null) {
    return null;
  }
  const date =
    value instanceof Date
      ? value
      : typeof value === "number"
        ? new Date(value)
        : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
    return null;
  }
  return date.toISOString().slice(0, 10);
}

function truncateForSnapshot(
  value: string | null | undefined,
  max = 300,
): string {
  const text = sanitizeMarkdownText(value ?? "");
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 3)}...`;
}
