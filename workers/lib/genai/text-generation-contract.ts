import type { Env } from "@workers/shared/bindings";
import { DEFAULT_GEMINI_MODEL } from "~/lib/gemini/model";
import { type GenaiProviderMode, resolveGenaiConfig } from "./config";

export const DEFAULT_GOOGLE_TEXT_MODEL = DEFAULT_GEMINI_MODEL;
export const CLINICAL_SUMMARY_OUTPUT_BUDGET = 65_536;

export type TextGenerationContract = {
  provider: GenaiProviderMode;
  model: string;
  maxOutputTokens: number;
};

export function resolveTextGenerationContract(
  env: Env,
  overrides: { model?: string; maxOutputTokens?: number } = {},
): TextGenerationContract {
  const genai = resolveGenaiConfig(env);
  const raw = (env as unknown as Record<string, unknown>).GEMINI_MODEL;
  const googleModel = typeof raw === "string" ? raw.trim() : "";
  return {
    provider: genai.mode,
    model:
      overrides.model?.trim() ||
      (genai.mode === "google"
        ? googleModel || DEFAULT_GOOGLE_TEXT_MODEL
        : genai.openAiModel?.trim() || ""),
    maxOutputTokens:
      overrides.maxOutputTokens ?? (genai.mode === "google" ? 8_192 : 65_536),
  };
}

export function clinicalSummaryGenerationKey(env: Env): string {
  const contract = resolveTextGenerationContract(env, {
    maxOutputTokens: CLINICAL_SUMMARY_OUTPUT_BUDGET,
  });
  return [contract.provider, contract.model, contract.maxOutputTokens]
    .map((value) => encodeURIComponent(String(value)))
    .join(":");
}
