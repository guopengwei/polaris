import { GoogleGenAI } from "@google/genai";
import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { z } from "zod";

import { isPatientRole } from "~/lib/constants/roles";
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

  if (!isPatientRole(user.role)) {
    return data(
      { status: "error", message: "Only patients can draft self reports." },
      { status: 403 },
    );
  }

  if (request.method.toUpperCase() !== "POST") {
    return data(
      { status: "error", message: "Method not allowed." },
      { status: 405 },
    );
  }

  const parsed = requestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return data(
      { status: "error", message: "Transcript is required." },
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
      { status: "error", message: "Voice draft is not configured." },
      { status: 503 },
    );
  }

  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const model = env?.GEMINI_MODEL || "gemini-3.7-flash";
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
