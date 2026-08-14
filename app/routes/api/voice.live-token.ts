import { GoogleGenAI, Modality } from "@google/genai";
import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";

import { isPatientRole } from "~/lib/constants/roles";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { normalizeProviderCredential } from "~/lib/provider-credentials";
import { requireUser } from "~/middlewares/auth-guard";

const DEFAULT_LIVE_MODEL = "gemini-3.1-flash-live-preview";

type VoiceEnv = Env & {
  GEMINI_API_KEY?: string;
  GEMINI_LIVE_MODEL?: string;
};

function getCloudflareEnv(context: ActionFunctionArgs["context"]) {
  return (context as { cloudflare?: { env?: VoiceEnv } }).cloudflare?.env;
}

function toIsoFromNow(minutes: number): string {
  return new Date(Date.now() + minutes * 60_000).toISOString();
}

function buildSystemInstruction(language: string): string {
  return [
    `Transcribe the patient's speech in ${language}.`,
    "Do not answer questions.",
    "Do not diagnose.",
    "Do not triage.",
    "Do not recommend treatment.",
    "Return transcription only.",
  ].join(" ");
}

export async function action({ request, context }: ActionFunctionArgs) {
  const { user } = await requireUser(request);

  if (!isPatientRole(user.role)) {
    return data(
      { status: "error", message: "Only patients can use voice dictation." },
      { status: 403 },
    );
  }

  if (request.method.toUpperCase() !== "POST") {
    return data(
      { status: "error", message: "Method not allowed." },
      { status: 405 },
    );
  }

  const env = getCloudflareEnv(context);
  const apiKey = normalizeProviderCredential(
    env?.GEMINI_API_KEY,
    env?.ENVIRONMENT,
  );
  if (!apiKey) {
    return data(
      { status: "error", message: "Voice dictation is not configured." },
      { status: 503 },
    );
  }

  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const language = languageResolution.language;
  const model = env?.GEMINI_LIVE_MODEL || DEFAULT_LIVE_MODEL;
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1alpha" },
  });
  const expiresAt = toIsoFromNow(30);

  const token = await client.authTokens.create({
    config: {
      uses: 1,
      expireTime: expiresAt,
      newSessionExpireTime: toIsoFromNow(1),
      liveConnectConstraints: {
        model,
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          systemInstruction: buildSystemInstruction(language),
        },
      },
      lockAdditionalFields: [
        "responseModalities",
        "systemInstruction",
        "inputAudioTranscription",
      ],
      httpOptions: { apiVersion: "v1alpha" },
    },
  });

  if (!token.name) {
    return data(
      { status: "error", message: "Voice dictation token was not issued." },
      { status: 502 },
    );
  }

  return data(
    {
      status: "success",
      token: token.name,
      model,
      language,
      expiresAt,
    },
    { status: 200 },
  );
}
