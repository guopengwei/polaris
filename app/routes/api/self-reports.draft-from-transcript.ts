import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { z } from "zod/v3";
import { isPatientRole } from "~/lib/constants/roles";
import { DEFAULT_GEMINI_MODEL } from "~/lib/gemini/model";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { normalizeProviderCredential } from "~/lib/provider-credentials";
import { createSelfReportDraftFromTranscript } from "~/lib/voice/self-report-draft.server";
import { requireUser } from "~/middlewares/auth-guard";

const requestSchema = z.object({
  transcript: z.string().trim().min(1).max(10_000),
  recordedAtFallback: z.string().regex(/^\d{4}-\d{2}-\d{2}$/u),
});

type DraftEnv = Env & {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
};

function getCloudflareEnv(context: ActionFunctionArgs["context"]) {
  return (context as { cloudflare?: { env?: DraftEnv } }).cloudflare?.env;
}

export async function action({ request, context }: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const apiErrors = getMergedDictionary(languageResolution.language).dashboard
    .selfReports.dialog.dictation.apiErrors;

  if (!isPatientRole(user.role)) {
    return data(
      {
        status: "error",
        code: "patient_role_required",
        message: apiErrors.patientOnlyDraft,
      },
      { status: 403 },
    );
  }

  if (request.method.toUpperCase() !== "POST") {
    return data(
      {
        status: "error",
        code: "method_not_allowed",
        message: apiErrors.methodNotAllowed,
      },
      { status: 405 },
    );
  }

  const parsed = requestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return data(
      {
        status: "error",
        code: "transcript_required",
        message: apiErrors.transcriptRequired,
      },
      { status: 400 },
    );
  }

  const env = getCloudflareEnv(context);
  const apiKey = normalizeProviderCredential(
    env?.GEMINI_API_KEY,
    env?.ENVIRONMENT,
  );
  if (!apiKey) {
    return data(
      {
        status: "error",
        code: "voice_draft_unavailable",
        message: apiErrors.draftUnavailable,
      },
      { status: 503 },
    );
  }

  const model = env?.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const { GoogleGenAI } = await import("@google/genai");
  const client = new GoogleGenAI({ apiKey });
  const draft = await createSelfReportDraftFromTranscript({
    transcript: parsed.data.transcript,
    language: languageResolution.language,
    recordedAtFallback: parsed.data.recordedAtFallback,
    model,
    generateContent: async (prompt) => {
      const response = await client.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });
      return { text: response.text ?? "" };
    },
  });

  return data({ status: "success", draft }, { status: 200 });
}
