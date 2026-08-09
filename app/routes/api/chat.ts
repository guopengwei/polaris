import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { resolveRequestId } from "@workers/shared/context";
import { recordLlmUsage } from "@workers/shared/llm-usage";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { convertToModelMessages, generateText, type UIMessage } from "ai";
import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { z } from "zod";
import {
  ASSISTANT_OUTPUT_SAFETY_POLICY_VERSION,
  assessAssistantOutputSafety,
} from "~/lib/assistant/output-safety";
import { buildRoleAwareSystemPrompt } from "~/lib/assistant/prompts";
import {
  ASSISTANT_AI_RELEASE_NOT_APPROVED_CODE,
  isAssistantAiReleaseApproved,
} from "~/lib/assistant/release";
import { estimateTokenUsage } from "~/lib/assistant/token-estimator";
import {
  detectAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { recordAcuteRiskAttentionEvent } from "~/lib/clinical/acute-risk-attention.server";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import { env } from "~/lib/env.server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  AssistantRateLimitError,
  enforceAssistantRateLimit,
} from "~/lib/services/assistant-rate-limit.server";
import {
  claimAssistantUserTurn,
  createAssistantMessage,
  getAssistantSession,
  getAssistantThreadMessages,
  getAssistantTurnState,
  markAssistantUserTurnStatus,
  touchAssistantSession,
  updateUsageCounters,
} from "~/lib/services/assistant-workspace.server";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntry,
} from "~/lib/services/audit-log.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";

export const maxDuration = 30;

const MAX_CHAT_REQUEST_BYTES = 64 * 1024;
const MAX_CHAT_MESSAGE_CHARS = 8_000;
class ChatPayloadTooLargeError extends Error {}
const chatPartSchema = z
  .object({
    type: z.string().min(1).max(64),
    text: z.string().max(MAX_CHAT_MESSAGE_CHARS).optional(),
  })
  .passthrough();
const chatRequestSchema = z
  .object({
    id: z.string().trim().min(1).max(128).optional(),
    sessionId: z.string().trim().min(1).max(128).optional(),
    patientId: z.string().trim().min(1).max(128).optional(),
    messages: z
      .array(
        z
          .object({
            id: z.string().max(128).optional(),
            role: z.enum(["user", "assistant"]),
            parts: z.array(chatPartSchema).min(1).max(8),
          })
          .passthrough(),
      )
      .max(50),
  })
  .strict();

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
  const requestId = resolveRequestId(request, crypto.randomUUID());
  let generationStartedAt: number | null = null;
  let providerUsageRecorded = false;
  let claimedUserTurn: {
    id: string;
    sessionId: string;
    patientId: string;
    attemptId: string;
  } | null = null;

  try {
    if (!isPatientRole(user.role) && !isCaregiverRole(user.role)) {
      return data({ error: uiCopy.common.messages.forbidden }, { status: 403 });
    }

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_CHAT_REQUEST_BYTES
    ) {
      return data({ error: errorsT.invalidRequestBody }, { status: 413 });
    }

    let body: unknown;
    try {
      body = await readJsonBodyWithLimit(request, MAX_CHAT_REQUEST_BYTES);
    } catch (error) {
    if (error instanceof AssistantRateLimitError) {
      return data({ error: error.message }, { status: 429 });
    }
    const failureCode =
      generationStartedAt != null
        ? "assistant_generation_failed"
        : "assistant_preparation_failed";
    if (claimedUserTurn) {
      try {
        await markAssistantUserTurnStatus({
          ...claimedUserTurn,
          status: "retryable_failure",
          failureCode,
        });
      } catch {
        // Preserve the original request failure; an active lease keeps the turn
        // blocked until it can be reclaimed safely.
      }
    }
    if (error instanceof Response) {
      throw error;
    }
    if (generationStartedAt != null) {
      if (!providerUsageRecorded) {
        recordLlmUsage(metrics, {
          provider: "google",
          feature: "assistant.chat",
          model: env.GEMINI_MODEL,
          status: "failed",
          durationMs: Date.now() - generationStartedAt,
        });
      }
      metrics.record("generation.operation", {
        dims: {
          provider: "gemini",
          feature: "assistant.chat",
          status: "failed",
        },
        values: {
          durationMs: Date.now() - generationStartedAt,
          sizeBytes: 0,
        },
        requestId,
      });
    }
    console.error("Chat API request failed", {
      requestId,
      failureCode,
      stage: generationStartedAt != null ? "generation" : "preparation",
    });
    return data({ error: errorsT.failedToProcessRequest }, { status: 500 });
  }
}

async function readJsonBodyWithLimit(request: Request, maxBytes: number) {
  const reader = request.body?.getReader();
  if (!reader) return null;

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel("chat_request_too_large");
      throw new ChatPayloadTooLargeError();
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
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

async function createStableAssistantMessageId(userMessageId: string) {
  const digest = await sha256Hex(
    JSON.stringify(["assistant-reply-v1", userMessageId]),
  );
  return `assistant-reply-${digest.slice(0, 48)}`;
}

async function createStableAcuteConflictUserMessageId(input: {
  sessionId: string;
  actorId: string;
  clientMessageId: string;
  content: string;
}) {
  const digest = await sha256Hex(
    JSON.stringify([
      "assistant-user-acute-conflict-v1",
      input.sessionId,
      input.actorId,
      input.clientMessageId,
      input.content,
    ]),
  );
  return `assistant-user-${digest.slice(0, 48)}`;
}

async function createStableUserMessageId(input: {
  sessionId: string;
  actorId: string;
  clientMessageId: string;
}) {
  const digest = await sha256Hex(
    JSON.stringify([
      "assistant-user-turn-v1",
      input.sessionId,
      input.actorId,
      input.clientMessageId,
    ]),
  );
  return `assistant-user-${digest.slice(0, 48)}`;
}
