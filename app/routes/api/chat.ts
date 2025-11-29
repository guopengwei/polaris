import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { buildRoleAwareSystemPrompt } from "~/lib/assistant/prompts";
import { estimateTokenUsage } from "~/lib/assistant/token-estimator";
import { isPatientRole } from "~/lib/constants/roles";
import { env } from "~/lib/env.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  AssistantRateLimitError,
  enforceAssistantRateLimit,
} from "~/lib/services/assistant-rate-limit.server";
import {
  createAssistantMessage,
  fetchAssistantContext,
  getAssistantSession,
  getAssistantThreadMessages,
  touchAssistantSession,
  updateUsageCounters,
} from "~/lib/services/assistant-workspace.server";
import { requireUser } from "~/middlewares/auth-guard";

export const maxDuration = 30;

type ChatRequestBody = {
  id?: string;
  sessionId?: string;
  messages?: UIMessage[];
};

export async function action({
  request,
  context: _context,
}: ActionFunctionArgs) {
  const { user } = await requireUser(request.headers);

  if (!isPatientRole(user.role)) {
    return data({ error: "Unauthorized" }, { status: 403 });
  }

  // Extract user's language preference from cookie
  const languageResolution = await resolveRequestLanguage(request);
  const language = languageResolution.language;

  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object") {
      return data({ error: "Invalid request body" }, { status: 400 });
    }

    const {
      messages: clientMessages,
      sessionId: explicitSessionId,
      id,
    } = body as ChatRequestBody;

    if (!Array.isArray(clientMessages) || clientMessages.length === 0) {
      return data({ error: "Missing messages" }, { status: 400 });
    }
    const messages = clientMessages as UIMessage[];

    const sessionId = explicitSessionId ?? id;

    if (!sessionId) {
      return data({ error: "Missing session ID" }, { status: 400 });
    }

    // Verify session exists and is active
    const session = await getAssistantSession(user.id, sessionId);
    if (!session || session.status === "archived") {
      return data({ error: "Session not found or archived" }, { status: 404 });
    }

    // Fetch patient context for the AI
    const context = await fetchAssistantContext(user.id);

    // Build system prompt with patient context and language
    const systemPrompt = buildRoleAwareSystemPrompt(
      user.role,
      user.name,
      undefined,
      language,
    );

    // Add context information to the system prompt
    const contextPrompt = buildContextPrompt(context);

    const lastClientMessage = messages[messages.length - 1];
    const userMessageContent = extractTextFromMessage(lastClientMessage).trim();
    if (!userMessageContent) {
      return data({ error: "Empty prompt" }, { status: 400 });
    }

    await enforceAssistantRateLimit(user.id);

    const existingMessages = await getAssistantThreadMessages(
      user.id,
      sessionId,
      { limit: 200 },
    );

    // Persist user message
    const userMessageId = crypto.randomUUID();
    await createAssistantMessage({
      id: userMessageId,
      sessionId,
      patientId: user.id,
      role: "user",
      content: userMessageContent,
      metadata: JSON.stringify({
        source: "workspace-ai-sdk",
        language,
      }),
      createdAt: new Date(),
    });

    await touchAssistantSession(user.id, sessionId);

    const sanitizedHistory = existingMessages.map(toUiMessage);
    const promptTokensEstimate = estimateTokenUsage(userMessageContent);

    await updateUsageCounters(user.id, {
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
    const result = streamText({
      model: google(env.GEMINI_MODEL),
      messages: convertToModelMessages(normalizedMessages),
      system: `${systemPrompt}\n\n${contextPrompt}`,
      onFinish: async ({ text, usage }) => {
        // Persist assistant message
        const assistantMessageId = crypto.randomUUID();
        await createAssistantMessage({
          id: assistantMessageId,
          sessionId,
          patientId: user.id,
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
        await touchAssistantSession(user.id, sessionId);

        // Update usage counters
        const promptTokenActual =
          "promptTokens" in usage
            ? Math.max(
                ((usage.promptTokens as number) ?? 0) - promptTokensEstimate,
                0,
              )
            : 0;
        const completionTokens =
          ("completionTokens" in usage
            ? (usage.completionTokens as number)
            : undefined) || estimateTokenUsage(text);

        await updateUsageCounters(user.id, {
          prompts: 0,
          responses: 1,
          tokensPrompt: promptTokenActual,
          tokensCompletion: completionTokens,
        });
      },
    });

    return result.toUIMessageStreamResponse({
      sendSources: false,
      sendReasoning: false,
    });
  } catch (error) {
    if (error instanceof AssistantRateLimitError) {
      return data({ error: error.message }, { status: 429 });
    }
    console.error("Chat API error:", error);
    return data({ error: "Failed to process chat request" }, { status: 500 });
  }
}

function buildContextPrompt(
  context: ReturnType<typeof fetchAssistantContext> extends Promise<infer T>
    ? T
    : never,
): string {
  const sections: string[] = [];

  sections.push("## Current Patient Context\n");

  // Documents
  if (context.documents.length > 0) {
    sections.push("### Recent Documents:");
    context.documents.slice(0, 3).forEach((doc) => {
      sections.push(
        `- ${doc.title || "Untitled"} (${doc.status}) - uploaded ${doc.uploadedAt}`,
      );
    });
  }

  // Biomarkers
  if (context.biomarkers.length > 0) {
    sections.push("\n### Biomarkers:");
    const flagged = context.biomarkers.filter((b) => b.isFlagged);
    if (flagged.length > 0) {
      sections.push("Flagged biomarkers:");
      flagged.forEach((b) => {
        sections.push(
          `- ${b.biomarker}: ${b.value}${b.unit || ""} (flagged) - observed ${b.observedAt}`,
        );
      });
    }
    sections.push("Recent biomarkers:");
    context.biomarkers.slice(0, 5).forEach((b) => {
      if (!b.isFlagged) {
        sections.push(
          `- ${b.biomarker}: ${b.value}${b.unit || ""} - observed ${b.observedAt}`,
        );
      }
    });
  }

  // Timeline
  if (context.timeline.length > 0) {
    sections.push("\n### Upcoming Timeline Events:");
    const now = new Date();
    const upcoming = context.timeline
      .filter((e) => new Date(e.eventDate) >= now)
      .slice(0, 3);
    upcoming.forEach((event) => {
      sections.push(
        `- ${event.title} (${event.eventType}) - ${event.eventDate}`,
      );
    });
  }

  // Self Reports
  if (context.selfReports.length > 0) {
    sections.push("\n### Recent Self-Reports:");
    context.selfReports.slice(0, 3).forEach((report) => {
      sections.push(
        `- ${report.category}${report.symptom ? ` - ${report.symptom}` : ""} (${report.severity || "N/A"}) - ${report.recordedAt}${report.notes ? `: ${report.notes}` : ""}`,
      );
    });
  }

  return sections.join("\n");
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
