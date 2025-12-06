import { and, desc, eq, isNull } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { sha256Hex } from "~/lib/crypto/hash";
import type * as schema from "~/lib/database/schema";
import {
  assistantMessages,
  biomarkerResults,
  deepSearchReports,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientContextSnapshots,
  patientSelfReports,
  timelineEvents,
  todo,
} from "~/lib/database/schema";

type PolarisDb = DrizzleD1Database<typeof schema>;

type ContextSnapshot = {
  summary: string;
  documentIds: string[];
  hash: string;
};

type ContextQueryClient = Pick<PolarisDb, "select" | "query">;

type PatientContextData = readonly [
  Array<{
    documentId: string;
    summary: string | null;
    updatedAt: Date | string | number | null;
  }>,
  Array<{
    recordedAt: Date | string | null;
    category: string | null;
    symptom: string | null;
    severity: string | null;
    notes: string | null;
  }>,
  (typeof biomarkerResults.$inferSelect)[],
  Array<{
    eventType: string | null;
    eventDate: string | null;
    title: string | null;
    description: string | null;
  }>,
  Array<{
    title: string | null;
    category: string | null;
    priority: string | null;
    dueDate: Date | string | null;
    completed: number | boolean | null;
  }>,
  Array<{
    content: string;
    createdAt: Date | string;
  }>,
  Array<{
    userQuery: string;
    createdAt: Date | string;
  }>,
];

/**
 * Updates the patient context snapshot by aggregating recent documents and self-reports.
 * This snapshot is used for AI-powered guideline recommendations.
 *
 * Called when:
 * - Documents are uploaded
 * - Timeline events are created/updated
 * - Biomarkers are created/updated
 *
 * Does NOT trigger automatic guideline analysis.
 */
export async function updatePatientContextSnapshot(
  db: PolarisDb,
  patientId: string,
  options?: {
    logger?: {
      info?: (message: string, meta?: Record<string, unknown>) => void;
      warn?: (message: string, meta?: Record<string, unknown>) => void;
    };
  },
): Promise<{ hash: string; updated: boolean }> {
  const logger = options?.logger;

  const context = await buildPatientContext(db, patientId, logger);
  if (!context) {
    logger?.info?.(
      "Skipping context snapshot update; no patient data available",
      { patientId },
    );
    return { hash: "", updated: false };
  }

  // Check if snapshot already exists with same hash
  const existing = await db
    .select({ id: patientContextSnapshots.id })
    .from(patientContextSnapshots)
    .where(
      and(
        eq(patientContextSnapshots.patientId, patientId),
        eq(patientContextSnapshots.inputHash, context.hash),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    logger?.info?.("Patient context snapshot already up to date", {
      patientId,
      hash: context.hash,
    });
    return { hash: context.hash, updated: false };
  }

  const now = new Date();
  await upsertContextSnapshot(db, patientId, context, now);

  logger?.info?.("Patient context snapshot updated", {
    patientId,
    hash: context.hash,
    documentCount: context.documentIds.length,
  });

  return { hash: context.hash, updated: true };
}

/**
 * Ensures the latest snapshot exists for a patient.
 * - Builds current context and computes hash
 * - If hash matches existing snapshot, returns it (no regeneration)
 * - If hash differs or no snapshot exists, creates new snapshot
 *
 * All LLM services should call this before processing.
 */
export async function ensureLatestSnapshot(
  db: PolarisDb,
  patientId: string,
  options?: {
    logger?: {
      info?: (message: string, meta?: Record<string, unknown>) => void;
      warn?: (message: string, meta?: Record<string, unknown>) => void;
    };
  },
): Promise<typeof patientContextSnapshots.$inferSelect | null> {
  const logger = options?.logger;

  // Build current context (includes all data types)
  const context = await buildPatientContext(db, patientId, logger);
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
    // Update lastAccessedAt and return existing
    const now = new Date();
    const existingSnapshot = existing[0];
    await db
      .update(patientContextSnapshots)
      .set({ lastAccessedAt: now })
      .where(eq(patientContextSnapshots.id, existingSnapshot.id));

    logger?.info?.("Using existing snapshot (hash unchanged)", {
      patientId,
      hash: context.hash,
    });
    return { ...existingSnapshot, lastAccessedAt: now };
  }

  // Hash changed or no snapshot exists - create new one
  const now = new Date();
  const snapshotId = crypto.randomUUID();

  await db
    .insert(patientContextSnapshots)
    .values({
      id: snapshotId,
      patientId,
      snapshotLevel: "patient",
      summary: context.summary,
      documentIds: JSON.stringify(context.documentIds),
      documentCount: context.documentIds.length,
      inputHash: context.hash,
      metadata: null,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    })
    .onConflictDoUpdate({
      target: [
        patientContextSnapshots.patientId,
        patientContextSnapshots.snapshotLevel,
        patientContextSnapshots.inputHash,
      ],
      set: {
        summary: context.summary,
        documentIds: JSON.stringify(context.documentIds),
        documentCount: context.documentIds.length,
        lastAccessedAt: now,
        generatedAt: now,
      },
    });

  logger?.info?.("Created new snapshot (content changed)", {
    patientId,
    hash: context.hash,
    documentCount: context.documentIds.length,
  });

  // Fetch and return the created/updated snapshot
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
  logger?: {
    info?: (message: string, meta?: Record<string, unknown>) => void;
    warn?: (message: string, meta?: Record<string, unknown>) => void;
  },
): Promise<ContextSnapshot | null> {
  const [
    insights,
    reports,
    biomarkers,
    events,
    todos,
    chatQueries,
    searchQueries,
  ] = await (async () => {
    try {
      return await db.transaction((tx) =>
        fetchPatientContextData(tx, patientId),
      );
    } catch (error) {
      if (!isTransactionUnsupportedError(error)) {
        throw error;
      }
      logger?.warn?.(
        "Falling back to non-transactional patient context build",
        {
          patientId,
        },
      );
      return fetchPatientContextData(db, patientId);
    }
  })();

  const summarySections: string[] = ["# Patient Context Snapshot", ""];
  const documentIds: string[] = [];
  let hasContent = false;

  const appendSection = (section: string[] | null | undefined) => {
    if (section && section.length > 0) {
      summarySections.push(...section);
      hasContent = true;
    }
  };

  const uniqueInsights = dedupeInsightsByDocument(insights, 25);
  appendSection(buildDocumentSummarySection(uniqueInsights, documentIds));
  appendSection(buildSelfReportSection(reports));
  appendSection(buildBiomarkerSection(biomarkers));
  appendSection(buildTimelineSection(events));
  appendSection(buildTodoSection(todos));

  const allQueries = [
    ...chatQueries.map((q) => ({
      query: q.content,
      date: q.createdAt,
      source: "chat" as const,
    })),
    ...searchQueries.map((q) => ({
      query: q.userQuery,
      date: q.createdAt,
      source: "search" as const,
    })),
  ]
    .sort((a, b) => {
      const aTime = a.date instanceof Date ? a.date.getTime() : 0;
      const bTime = b.date instanceof Date ? b.date.getTime() : 0;
      return bTime - aTime;
    })
    .slice(0, 20);

  appendSection(buildQuestionSection(allQueries));

  if (!hasContent) {
    return null;
  }

  const rawSummary = summarySections.join("\n").trim();
  const summary = rawSummary.slice(0, 18_000);
  const hash = await sha256Hex(
    JSON.stringify({ summary: rawSummary, documentIds }),
  );
  return { summary, documentIds, hash };
}

async function fetchPatientContextData(
  client: ContextQueryClient,
  patientId: string,
): Promise<PatientContextData> {
  const rawInsights = await client
    .select({
      documentId: documentInsights.documentId,
      jobId: documentInsights.jobId,
      summary: documentInsights.summary,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .where(eq(documentInsights.patientId, patientId))
    .orderBy(desc(documentInsights.updatedAt))
    .limit(50);

  const [latestJobs, documentStatuses] = await Promise.all([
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
      })
      .from(documents)
      .where(eq(documents.patientId, patientId)),
  ]);

  const latestJobByDocument = new Map<string, string>();
  for (const job of latestJobs) {
    if (!latestJobByDocument.has(job.documentId)) {
      latestJobByDocument.set(job.documentId, job.jobId);
    }
  }

  const documentStatusMap = new Map(
    documentStatuses.map((row) => [row.id, row.status]),
  );

  const insights = rawInsights
    .filter((insight) => {
      const latestJobId = latestJobByDocument.get(insight.documentId);
      if (latestJobId && latestJobId !== insight.jobId) return false;
      const docStatus = documentStatusMap.get(insight.documentId);
      return docStatus === "ready";
    })
    .map((insight) => ({
      documentId: insight.documentId,
      summary: insight.summary,
      updatedAt: insight.updatedAt,
    }))
    .slice(0, 25);

  const reports = await client
    .select({
      recordedAt: patientSelfReports.recordedAt,
      category: patientSelfReports.category,
      symptom: patientSelfReports.symptom,
      severity: patientSelfReports.severity,
      notes: patientSelfReports.notes,
    })
    .from(patientSelfReports)
    .where(eq(patientSelfReports.patientId, patientId))
    .orderBy(desc(patientSelfReports.recordedAt))
    .limit(25);

  const biomarkers = await client.query.biomarkerResults.findMany({
    where: eq(biomarkerResults.patientId, patientId),
    orderBy: (result, { desc: orderDesc }) => [
      orderDesc(result.observedAt),
      orderDesc(result.createdAt),
    ],
    limit: 12,
  });

  const events = await client
    .select({
      eventType: timelineEvents.eventType,
      eventDate: timelineEvents.eventDate,
      title: timelineEvents.title,
      description: timelineEvents.description,
    })
    .from(timelineEvents)
    .where(eq(timelineEvents.patientId, patientId))
    .orderBy(desc(timelineEvents.eventDate))
    .limit(25);

  const todos = await client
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
    .limit(25);

  const chatQueries = await client
    .select({
      content: assistantMessages.content,
      createdAt: assistantMessages.createdAt,
    })
    .from(assistantMessages)
    .where(
      and(
        eq(assistantMessages.patientId, patientId),
        eq(assistantMessages.role, "user"),
      ),
    )
    .orderBy(desc(assistantMessages.createdAt))
    .limit(25);

  const searchQueries = await client
    .select({
      userQuery: deepSearchReports.userQuery,
      createdAt: deepSearchReports.createdAt,
    })
    .from(deepSearchReports)
    .where(eq(deepSearchReports.patientId, patientId))
    .orderBy(desc(deepSearchReports.createdAt))
    .limit(10);

  return [
    insights,
    reports,
    biomarkers,
    events,
    todos,
    chatQueries,
    searchQueries,
  ] as const;
}

async function upsertContextSnapshot(
  db: PolarisDb,
  patientId: string,
  context: ContextSnapshot,
  timestamp: Date,
): Promise<void> {
  await db
    .insert(patientContextSnapshots)
    .values({
      id: crypto.randomUUID(),
      patientId,
      snapshotLevel: "patient",
      summary: context.summary,
      documentIds: JSON.stringify(context.documentIds),
      documentCount: context.documentIds.length,
      inputHash: context.hash,
      metadata: null,
      tokenCount: null,
      generatedAt: timestamp,
      lastAccessedAt: timestamp,
      createdAt: timestamp,
    })
    .onConflictDoUpdate({
      target: [
        patientContextSnapshots.patientId,
        patientContextSnapshots.snapshotLevel,
        patientContextSnapshots.inputHash,
      ],
      set: {
        summary: context.summary,
        documentIds: JSON.stringify(context.documentIds),
        documentCount: context.documentIds.length,
        lastAccessedAt: timestamp,
        generatedAt: timestamp,
      },
    });
}

function describeBiomarkerValue(
  row: typeof biomarkerResults.$inferSelect,
): string {
  if (row.resultType === "qualitative") {
    return row.stringValue?.trim() || "Not reported";
  }
  if (typeof row.value === "number" && Number.isFinite(row.value)) {
    const unit = row.unit?.trim() ? ` ${row.unit.trim()}` : "";
    return `${row.value}${unit}`;
  }
  if (row.stringValue?.trim()) {
    return row.stringValue.trim();
  }
  return "Not reported";
}

function formatObservedDate(value: string | null): string {
  if (!value) {
    return "an unknown date";
  }
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return value;
  }
  return new Date(parsed).toISOString().slice(0, 10);
}

function isTransactionUnsupportedError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  const cause = describeCause(error)?.toLowerCase() ?? "";
  if (message.includes("failed query: begin")) {
    return true;
  }
  if (cause.includes("state.storage.transaction")) {
    return true;
  }
  return false;
}

function describeCause(error: Error): string | undefined {
  if (error.cause instanceof Error) {
    return error.cause.message;
  }
  if (typeof error.cause === "string") {
    return error.cause;
  }
  return undefined;
}

function dedupeInsightsByDocument(
  records: Array<{
    documentId: string;
    summary: string | null;
    updatedAt: Date | string | number | null;
  }>,
  limit: number,
): Array<{
  documentId: string;
  summary: string | null;
  updatedAt: Date | string | number | null;
}> {
  const seen = new Set<string>();
  const result: Array<{
    documentId: string;
    summary: string | null;
    updatedAt: Date | string | number | null;
  }> = [];
  for (const record of records) {
    if (seen.has(record.documentId)) continue;
    seen.add(record.documentId);
    result.push(record);
    if (result.length >= limit) break;
  }
  return result;
}

function buildDocumentSummarySection(
  insights: Array<{
    documentId: string;
    summary: string | null;
    updatedAt: Date | string | number | null;
  }>,
  documentIds: string[],
): string[] | null {
  const lines: string[] = [];
  insights.forEach((insight, index) => {
    const baseSummary =
      insight.summary && insight.summary.trim().length > 0
        ? insight.summary
        : `Summary not available yet for document ${insight.documentId.slice(0, 8)}`;
    const normalizedSummary = truncateForSnapshot(
      sanitizeMarkdownText(baseSummary),
      600,
    );
    const updatedAt = formatSnapshotDate(insight.updatedAt);
    const metadata = updatedAt ? ` _(updated ${updatedAt})_` : "";
    lines.push(`${index + 1}. ${normalizedSummary}${metadata}`);
    documentIds.push(insight.documentId);
  });
  if (lines.length === 0) {
    return null;
  }
  return ["## Document Summaries", ...lines, ""];
}

function buildSelfReportSection(
  reports: Array<{
    recordedAt: Date | string | null;
    category: string | null;
    symptom: string | null;
    severity: string | null;
    notes: string | null;
  }>,
): string[] | null {
  if (reports.length === 0) {
    return null;
  }
  const rows = reports.map((report) => [
    formatSnapshotDate(report.recordedAt) ?? "unknown",
    sanitizeMarkdownText(report.category ?? "symptom"),
    sanitizeMarkdownText(report.symptom),
    sanitizeMarkdownText(report.severity),
    truncateForSnapshot(sanitizeMarkdownText(report.notes)),
  ]);
  return [
    "## Self Reports",
    ...buildMarkdownTable(
      ["Date", "Category", "Symptom", "Severity", "Notes"],
      rows,
    ),
    "",
  ];
}

function buildBiomarkerSection(
  biomarkers: (typeof biomarkerResults.$inferSelect)[],
): string[] | null {
  if (biomarkers.length === 0) {
    return null;
  }
  const rows = biomarkers.map((biomarker) => [
    sanitizeMarkdownText(biomarker.biomarker ?? "Unknown biomarker"),
    sanitizeMarkdownText(describeBiomarkerValue(biomarker)),
    biomarker.isFlagged ? "yes" : "no",
    formatObservedDate(biomarker.observedAt),
  ]);
  return [
    "## Biomarkers",
    ...buildMarkdownTable(["Biomarker", "Value", "Flagged", "Observed"], rows),
    "",
  ];
}

function buildTimelineSection(
  events: Array<{
    eventType: string | null;
    eventDate: string | null;
    title: string | null;
    description: string | null;
  }>,
): string[] | null {
  if (events.length === 0) {
    return null;
  }
  const rows = events.map((event) => [
    formatSnapshotDate(event.eventDate) ?? "unknown",
    sanitizeMarkdownText(event.eventType ?? "event"),
    sanitizeMarkdownText(event.title ?? "Untitled event"),
    truncateForSnapshot(sanitizeMarkdownText(event.description)),
  ]);
  return [
    "## Timeline",
    ...buildMarkdownTable(["Date", "Type", "Title", "Description"], rows),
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
): string[] | null {
  if (todos.length === 0) {
    return null;
  }
  const rows = todos.map((task) => [
    task.completed ? "done" : "open",
    sanitizeMarkdownText(task.category ?? "other"),
    sanitizeMarkdownText(task.priority ?? "normal"),
    sanitizeMarkdownText(task.title ?? "Untitled task"),
    formatSnapshotDate(task.dueDate) ?? "—",
  ]);
  return [
    "## Care Tasks",
    ...buildMarkdownTable(
      ["Status", "Category", "Priority", "Title", "Due"],
      rows,
    ),
    "",
  ];
}

function buildQuestionSection(
  entries: Array<{
    query: string;
    date: Date | string | null;
    source: "chat" | "search";
  }>,
): string[] | null {
  if (entries.length === 0) {
    return null;
  }
  const lines = ["## Patient Questions"];
  entries.forEach((entry) => {
    const when = formatSnapshotDate(entry.date) ?? "recent";
    const label = entry.source === "chat" ? "assistant-chat" : "deep-search";
    lines.push(
      `- **${label}** (${when}): ${truncateForSnapshot(entry.query, 200)}`,
    );
  });
  lines.push("");
  return lines;
}

function buildMarkdownTable(headers: string[], rows: string[][]): string[] {
  if (rows.length === 0) {
    return [];
  }
  const normalizedHeaders = headers.map((header) =>
    sanitizeMarkdownText(header),
  );
  const tableLines = [
    `| ${normalizedHeaders.join(" | ")} |`,
    `| ${normalizedHeaders.map(() => "---").join(" | ")} |`,
  ];
  rows.forEach((row) => {
    const normalizedRow = row.map(
      (cell) => sanitizeMarkdownText(cell ?? "") || "—",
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
  max = 180,
): string {
  const text = sanitizeMarkdownText(value ?? "");
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 3)}...`;
}
