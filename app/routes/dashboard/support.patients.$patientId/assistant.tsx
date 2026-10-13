import { and, eq } from "drizzle-orm";
import { data, href, redirect } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { documents } from "~/lib/database/schema";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  type AssistantSnapshotSignals,
  type AssistantThreadSummary,
  type AssistantWorkspaceContext,
  archiveAssistantSession,
  createAssistantSessionRecord,
  ensureAssistantSession,
  extractAssistantSnapshotSignals,
  findNextTimelineEvent,
  generatePromptSuggestions,
  getAssistantThreadMessages,
  listAssistantThreads,
  slugifyId,
} from "~/lib/services/assistant-workspace.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import { requireUser } from "~/middlewares/auth-guard";
import AssistantWorkspaceRoute, { meta } from "~/routes/dashboard/assistant";
import type { Route } from "./+types/assistant";

type LoaderData = {
  threads: AssistantThreadSummary[];
  activeSessionId: string | null;
  messages: Array<{
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    createdAt: string;
    tokenEstimate: number | null;
  }>;
  suggestions: ReturnType<typeof generatePromptSuggestions>;
  insights: AssistantWorkspaceInsights;
  userName: string;
  metaTitle: string;
  proxyPatientId: string;
};

type SnapshotRecord = Awaited<ReturnType<typeof ensureLatestSnapshot>>;

type AssistantWorkspaceInsights = {
  flaggedBiomarkers: number;
  upcomingEvent: {
    id: string;
    title: string;
    eventDate: string;
  } | null;
  latestDocument: {
    id: string;
    title: string | null;
    status: string;
    uploadedAt: string;
  } | null;
};

export { meta };

function getAssistantBasePath(proxyPatientId: string) {
  return `/dashboard/support/patients/${proxyPatientId}/assistant`;
}

function getAssistantSessionPath(
  proxyPatientId: string,
  sessionId?: string | null,
) {
  const basePath = getAssistantBasePath(proxyPatientId);
  if (!sessionId) return basePath;
  return `${basePath}?sessionId=${sessionId}`;
}

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: { proxyPatientId?: string } | undefined,
  ) => {
    const proxyPatientId = loaderData?.proxyPatientId;
    const to = proxyPatientId
      ? href("/dashboard/support/patients/:patientId/assistant", {
          patientId: proxyPatientId,
        })
      : href("/dashboard/support");

    return {
      label: t("dashboard.assistant.breadcrumb"),
      to,
    };
  },
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw redirect("/dashboard/support");
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const proxyPatientId = params.patientId;

  if (!proxyPatientId) {
    throw new Response(uiCopy.common.messages.invalidRequest, { status: 400 });
  }

  await requirePatientWorkspaceCapability(
    request,
    proxyPatientId,
    "assistant.use",
  );
  const proxyPatient = await db.query.user.findFirst({
    where: (fields, { eq }) => eq(fields.id, proxyPatientId),
  });
  if (!proxyPatient) throw new Response(null, { status: 404 });
  const patientId = proxyPatient.id;

  const url = new URL(request.url);
  const requestedSessionId = url.searchParams.get("sessionId");
  const aiLanguage = await resolveEffectiveAiLanguage({
    request,
    user: proxyPatient,
  });
  const assistantCopy = getMergedDictionary(aiLanguage).dashboard.assistant;

  const ensuredSession = await ensureAssistantSession(patientId, {
    actorId: user.id,
    actorRole: "caregiver",
    language: aiLanguage,
  });
  const [threads, snapshot] = await Promise.all([
    listAssistantThreads(patientId, {
      language: aiLanguage,
      access: { actorId: user.id, actorRole: "caregiver" },
      copy: {
        threadFallbackTitle: assistantCopy.threadFallbackTitle,
        sessionFromTemplate: assistantCopy.sessionFromTemplate,
      },
    }),
    ensureLatestSnapshot(db, patientId),
  ]);

  const assistantContext: AssistantWorkspaceContext = {
    summary: snapshot?.summary ?? null,
  };
  const suggestions = generatePromptSuggestions(
    assistantContext,
    user.role,
    aiLanguage,
  );
  const snapshotSignals = extractAssistantSnapshotSignals(
    assistantContext.summary,
  );
  const insights = await buildAssistantInsights({
    patientId,
    snapshot,
    signals: snapshotSignals,
  });

  const defaultSessionId =
    requestedSessionId &&
    threads.some((thread) => thread.id === requestedSessionId)
      ? requestedSessionId
      : ensuredSession.id;

  const activeSessionId =
    threads.find((thread) => thread.id === defaultSessionId)?.id ??
    threads.at(0)?.id ??
    ensuredSession.id;

  const messages = activeSessionId
    ? await getAssistantThreadMessages(patientId, activeSessionId, {
        limit: 200,
        access: { actorId: user.id, actorRole: "caregiver" },
      })
    : [];

  return data<LoaderData>({
    threads,
    activeSessionId,
    messages,
    suggestions,
    insights,
    userName: user.name,
    metaTitle: assistantCopy.metaTitle,
    proxyPatientId,
  });
}

export async function action({ request, params }: Route.ActionArgs) {
  const { user } = await requireUser(request);

  if (!isCaregiverRole(user.role)) {
    throw redirect("/dashboard/support");
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const proxyPatientId = params.patientId;

  if (!proxyPatientId) {
    return data(
      {
        error: uiCopy.common.messages.invalidRequest,
      },
      { status: 400 },
    );
  }

  await requirePatientWorkspaceCapability(
    request,
    proxyPatientId,
    "assistant.use",
  );
  const proxyPatient = await db.query.user.findFirst({
    where: (fields, { eq }) => eq(fields.id, proxyPatientId),
  });
  if (!proxyPatient) throw new Response(null, { status: 404 });

  const formData = await request.formData();
  const intent = String(formData.get("_intent") ?? "");
  const aiLanguage = await resolveEffectiveAiLanguage({
    request,
    user: proxyPatient,
  });
  const assistantCopy = getMergedDictionary(aiLanguage).dashboard.assistant;

  if (intent === "create-session") {
    const session = await createAssistantSessionRecord(proxyPatient.id, {
      actorId: user.id,
      actorRole: "caregiver",
      language: aiLanguage,
    });
    return redirect(getAssistantSessionPath(proxyPatientId, session.id));
  }

  if (intent === "archive-session") {
    const sessionId = String(formData.get("sessionId") ?? "");
    if (!sessionId) {
      return data(
        {
          error: assistantCopy.actions.missingSessionId,
        },
        { status: 400 },
      );
    }
    await archiveAssistantSession(proxyPatient.id, sessionId, {
      actorId: user.id,
      actorRole: "caregiver",
    });
    return redirect(getAssistantBasePath(proxyPatientId));
  }

  return data(
    {
      error: assistantCopy.actions.unsupportedAction,
    },
    { status: 400 },
  );
}

export default AssistantWorkspaceRoute;

async function buildAssistantInsights({
  patientId,
  snapshot,
  signals,
}: {
  patientId: string;
  snapshot: SnapshotRecord;
  signals: AssistantSnapshotSignals;
}): Promise<AssistantWorkspaceInsights> {
  const latestDocument = snapshot
    ? await resolveLatestDocument(patientId, snapshot)
    : null;
  const upcomingEventSignal = findNextTimelineEvent(signals.timelineEvents);
  const upcomingEvent = upcomingEventSignal
    ? {
        id: `timeline-${slugifyId(
          `${upcomingEventSignal.title}-${upcomingEventSignal.eventDate}`,
        )}`,
        title: upcomingEventSignal.title,
        eventDate: upcomingEventSignal.eventDate,
      }
    : null;

  return {
    flaggedBiomarkers: signals.flaggedBiomarkers.length,
    upcomingEvent,
    latestDocument,
  };
}

async function resolveLatestDocument(
  patientId: string,
  snapshot: Exclude<SnapshotRecord, null>,
) {
  const documentIds = parseDocumentIds(snapshot.documentIds);
  const [latestDocumentId] = documentIds;
  if (!latestDocumentId) {
    return null;
  }
  const document = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, latestDocumentId),
      eq(documents.patientId, patientId),
    ),
  });
  if (!document) {
    return null;
  }
  const uploadedAt =
    document.uploadedAt ?? document.createdAt ?? new Date().toISOString();
  return {
    id: document.id,
    title: document.title,
    status: document.status,
    uploadedAt: toIsoString(uploadedAt),
  };
}

function parseDocumentIds(serialised: string | null): string[] {
  if (!serialised) {
    return [];
  }
  try {
    const parsed = JSON.parse(serialised) as unknown;
    if (Array.isArray(parsed)) {
      return parsed
        .map((value) => (typeof value === "string" ? value : null))
        .filter((value): value is string => Boolean(value));
    }
  } catch {
    return [];
  }
  return [];
}

function toIsoString(value: Date | string | number | null): string {
  if (!value) {
    return new Date().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "number") {
    return new Date(value).toISOString();
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed)
    ? new Date().toISOString()
    : new Date(parsed).toISOString();
}
