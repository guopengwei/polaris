import type { LanguageCode } from "./types";

export const I18N_TRANSLATION_RULE_VERSION = "polaris-i18n-v2" as const;

export type TranslatedDerivative<T> = {
  readonly source: {
    readonly artifactType: string;
    readonly artifactId: string;
    readonly revisionHash: string;
  };
  readonly languagePair: {
    readonly source: LanguageCode;
    readonly target: LanguageCode;
  };
  readonly generatedAt: string;
  readonly automatedTranslation: true;
  readonly verified: false;
  readonly translationRuleVersion: string;
  readonly promptVersion: string;
  readonly content: T;
};

export function createTranslatedDerivative<T>(input: {
  artifactType: string;
  artifactId: string;
  sourceRevisionHash: string;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  generatedAt: string;
  translationRuleVersion: string;
  promptVersion: string;
  content: T;
}): TranslatedDerivative<T> {
  return {
    source: {
      artifactType: input.artifactType,
      artifactId: input.artifactId,
      revisionHash: input.sourceRevisionHash,
    },
    languagePair: {
      source: input.sourceLanguage,
      target: input.targetLanguage,
    },
    generatedAt: input.generatedAt,
    automatedTranslation: true,
    verified: false,
    translationRuleVersion: input.translationRuleVersion,
    promptVersion: input.promptVersion,
    content: input.content,
  };
}

export function translatedDerivativeCacheKeyParts(input: {
  artifactType: string;
  artifactId: string;
  sourceRevisionHash: string;
  sourceLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  translationRuleVersion: string;
  promptVersion: string;
}): readonly string[] {
  return [
    input.artifactType,
    input.artifactId,
    input.sourceRevisionHash,
    input.sourceLanguage,
    input.targetLanguage,
    input.translationRuleVersion,
    input.promptVersion,
  ];
}
