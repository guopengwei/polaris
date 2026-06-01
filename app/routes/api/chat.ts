import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { buildRoleAwareSystemPrompt } from "~/lib/assistant/prompts";
import { estimateTokenUsage } from "~/lib/assistant/token-estimator";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { env } from "~/lib/env.server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { buildAssistantSupplementalContext } from "~/lib/services/assistant-context.server";
import {
  AssistantRateLimitError,
  enforceAssistantRateLimit,
} from "~/lib/services/assistant-rate-limit.server";
import {
  createAssistantMessage,
  getAssistantSession,
  getAssistantThreadMessages,
  touchAssistantSession,
  updateUsageCounters,
} from "~/lib/services/assistant-workspace.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";

export const maxDuration = 30;

type ChatRequestBody = {
  id?: string;
  sessionId?: string;
  messages?: UIMessage[];
  patientId?: string;
};

export async function action({ request, context }: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);
  const errorsT = uiCopy.dashboard.assistant.apiErrors;
  const cloudflareEnv = (context as { cloudflare?: { env?: Env } }).cloudflare
    ?.env;
  const metrics = createMetricsDispatcher({
    dataset: cloudflareEnv?.METRICS,
    scope: "app",
  });
  const requestId =
    request.headers.get("cf-ray") ??
    request.headers.get("x-request-id") ??
    undefined;
  let streamStartedAt: number | null = null;

  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object") {
      return data({ error: errorsT.invalidRequestBody }, { status: 400 });
    }

    const {
      messages: clientMessages,
      sessionId: explicitSessionId,
      id,
      patientId: requestedPatientId,
    } = body as ChatRequestBody;

    let patientId = user.id;
    let patientContextForLanguage: { id: string; role: unknown } = {
      id: user.id,
      role: user.role,
    };
    let patientDisplayName = user.name;
    const promptRole = isPatientRole(user.role) ? user.role : "patient";

    if (isPatientRole(user.role)) {
      if (
        typeof requestedPatientId === "string" &&
        requestedPatientId.trim() &&
        requestedPatientId.trim() !== user.id
      ) {
        return data(
          { error: uiCopy.common.messages.forbidden },
          { status: 403 },
        );
      }
    } else if (isCaregiverRole(user.role)) {
      if (
        typeof requestedPatientId !== "string" ||
        !requestedPatientId.trim()
      ) {
        return data(
          {
            error: uiCopy.common.messages.patientIdRequired,
          },
          { status: 400 },
        );
      }

      const { proxyPatient } = await resolveProxyContext(
        user.id,
        requestedPatientId.trim(),
      );
      patientId = proxyPatient.id;
      patientContextForLanguage = {
        id: proxyPatient.id,
        role: proxyPatient.role,
      };
      patientDisplayName = proxyPatient.name;
    } else {
      return data({ error: uiCopy.common.messages.forbidden }, { status: 403 });
    }

    if (!Array.isArray(clientMessages) || clientMessages.length === 0) {
      return data({ error: errorsT.missingMessages }, { status: 400 });
    }
    const messages = clientMessages as UIMessage[];

    const sessionId = explicitSessionId ?? id;

    if (!sessionId) {
      return data({ error: errorsT.missingSessionId }, { status: 400 });
    }

    // Use the effective AI language for this request
    // (stored preference > request-derived fallback).
    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user: patientContextForLanguage,
    });
    recordAiLanguageResolution({
      env: cloudflareEnv,
      feature: "assistant.chat",
      userRole: user.role,
      resolution: languageResolution,
      requestId,
    });
    const language = languageResolution.language;

    // Verify session exists and is active
    const session = await getAssistantSession(patientId, sessionId);
    if (!session || session.status === "archived") {
      return data(
        { error: errorsT.sessionNotFoundOrArchived },
        { status: 404 },
      );
    }

    // Load the latest patient context snapshot (creates if needed)
    const snapshot = await ensureLatestSnapshot(db, patientId);

    // Build system prompt with patient context and language
    const systemPrompt = buildRoleAwareSystemPrompt(
      promptRole,
      patientDisplayName,
      undefined,
      language,
    );

    // Use snapshot summary as context with interpretation guidance
    const contextPrompt = snapshot?.summary
      ? `## Current Patient Context

The following is a structured snapshot of the patient's clinical data. Use this to answer questions accurately.

### How to interpret this context:
- **Patient Demographics**: Basic profile information including diagnosis and stage
- **Clinical Entities**: Aggregated diagnoses, treatments, and medications from all documents
- **Document Summaries**: Key findings from uploaded medical documents, ordered by recency
- **Self-Reported Symptoms**: Patient-reported symptoms with severity and dates
- **Biomarkers**: Lab results and genetic markers. Multiple readings per biomarker show trends over time. "Flagged" indicates out-of-range values.
- **Timeline**: Clinical events in chronological order
- **Care Tasks**: Upcoming appointments and action items
- **Patient Questions**: Recent questions the patient has asked, showing their concerns and information needs

### Guidelines for using this context:
- When discussing biomarker trends, compare multiple readings if available (e.g., "Your CA 19-9 has increased from 45 to 120 to 350")
- Flagged biomarkers warrant attention but avoid alarming language - explain what it means and suggest follow-up
- Cross-reference information across sections (e.g., connect symptoms to recent treatments or biomarker changes)
- If data is missing or incomplete, say so rather than speculating
- Always cite specific dates when discussing clinical events or test results

${snapshot.summary}`
      : "";
    const supplementalContextPrompt = await buildAssistantSupplementalContext(
      db,
      patientId,
    );

    const lastClientMessage = messages[messages.length - 1];
    const userMessageContent = extractTextFromMessage(lastClientMessage).trim();
    if (!userMessageContent) {
      return data({ error: errorsT.emptyPrompt }, { status: 400 });
    }

    await enforceAssistantRateLimit(patientId);

    const existingMessages = await getAssistantThreadMessages(
      patientId,
      sessionId,
      { limit: 200 },
    );

    // Persist user message
    const userMessageId = crypto.randomUUID();
    await createAssistantMessage({
      id: userMessageId,
      sessionId,
      patientId,
      role: "user",
      content: userMessageContent,
      metadata: JSON.stringify({
        source: "workspace-ai-sdk",
        language,
      }),
      createdAt: new Date(),
    });

    await touchAssistantSession(patientId, sessionId);

    const sanitizedHistory = existingMessages.map(toUiMessage);
    const promptTokensEstimate = estimateTokenUsage(userMessageContent);

    await updateUsageCounters(patientId, {
      prompts: 1,
      responses: 0,
      tokensPrompt: promptTokensEstimate,
      tokensCompletion: 0,
    });

    const normalizedMessages: UIMessage[] = [
      ...sanitizedHistory,
      {
        id: userMessageId,
        role: "user",
        parts: [{ type: "text" as const, text: userMessageContent }],
      },
    ];

    // Initialize Google AI with API key
    const google = createGoogleGenerativeAI({
      apiKey: env.GEMINI_API_KEY,
    });

    // Stream the AI response
    streamStartedAt = Date.now();
    const result = streamText({
      model: google(env.GEMINI_MODEL),
      messages: convertToModelMessages(normalizedMessages),
      system: [systemPrompt, contextPrompt, supplementalContextPrompt]
        .filter(Boolean)
        .join("\n\n"),
      onFinish: async ({ text, usage }) => {
        // Persist assistant message
        const assistantMessageId = crypto.randomUUID();
        await createAssistantMessage({
          id: assistantMessageId,
          sessionId,
          patientId,
          role: "assistant",
          content: text,
          metadata: JSON.stringify({
            source: "workspace-ai-sdk",
            model: env.GEMINI_MODEL,
            usage,
            language,
          }),
          tokenCount: usage.totalTokens,
          createdAt: new Date(),
        });

        // Update session activity
        await touchAssistantSession(patientId, sessionId);

        // Update usage counters
        const requestTokens =
          "promptTokens" in usage
            ? Math.max((usage.promptTokens as number) ?? 0, 0)
            : promptTokensEstimate;
        const promptTokenActual = Math.max(
          requestTokens - promptTokensEstimate,
          0,
        );
        const completionTokens =
          ("completionTokens" in usage
            ? (usage.completionTokens as number)
            : undefined) || estimateTokenUsage(text);

        await updateUsageCounters(patientId, {
          prompts: 0,
          responses: 1,
          tokensPrompt: promptTokenActual,
          tokensCompletion: completionTokens,
        });

        const streamDurationMs = Date.now() - (streamStartedAt ?? Date.now());
        metrics.record("gemini.call", {
          dims: {
            provider: "gemini",
            feature: "assistant.chat",
            model: env.GEMINI_MODEL,
          },
          values: {
            requestTokens,
            responseTokens: completionTokens,
          },
          traceId: sessionId,
          requestId,
        });
        metrics.record("streaming.operation", {
          dims: {
            provider: "gemini",
            feature: "assistant.chat",
            status: "succeeded",
          },
          values: {
            durationMs: streamDurationMs,
            sizeBytes: new TextEncoder().encode(text).byteLength,
          },
          traceId: sessionId,
          requestId,
        });
      },
    });

    // Return a plain text stream (deltas only) so the client can consume the
    // response without bundling the AI SDK UI stream helpers.
    return result.toTextStreamResponse();
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    if (error instanceof AssistantRateLimitError) {
      return data({ error: error.message }, { status: 429 });
    }
    const failure = error instanceof Error ? error : new Error(String(error));
    if (streamStartedAt != null) {
      metrics.record("streaming.operation", {
        dims: {
          provider: "gemini",
          feature: "assistant.chat",
          status: "failed",
        },
        values: {
          durationMs: Date.now() - streamStartedAt,
          sizeBytes: 0,
        },
        requestId,
        error: failure.message,
      });
    }
    console.error("Chat API error:", failure);
    return data({ error: errorsT.failedToProcessRequest }, { status: 500 });
  }
}

function extractTextFromMessage(message: UIMessage | undefined) {
  if (!message || message.role !== "user") {
    return "";
  }
  return message.parts
    .filter((part) => part.type === "text")
    .map((part) => ("text" in part ? part.text : ""))
    .join(" ");
}

function toUiMessage(
  message: Awaited<ReturnType<typeof getAssistantThreadMessages>>[number],
): UIMessage {
  return {
    id: message.id,
    role: message.role,
    parts: [
      {
        type: "text" as const,
        text: message.content,
      },
    ],
  };
}
