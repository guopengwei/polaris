import { describe, expect, it } from "vitest";
import {
  createTranslatedDerivative,
  translatedDerivativeCacheKeyParts,
} from "~/lib/i18n/translated-derivative";

describe("translated derivative provenance", () => {
  it("keys and labels a derivative with immutable source provenance", () => {
    const identity = {
      artifactType: "message",
      artifactId: "message-1",
      sourceRevisionHash: "revision-7",
      sourceLanguage: "en" as const,
      targetLanguage: "es" as const,
      translationRuleVersion: "rules-2",
      promptVersion: "prompt-4",
    };
    const derivative = createTranslatedDerivative({
      ...identity,
      generatedAt: "2026-08-20T00:00:00.000Z",
      content: { body: "Contenido traducido" },
    });

    expect(translatedDerivativeCacheKeyParts(identity)).toEqual([
      "message",
      "message-1",
      "revision-7",
      "en",
      "es",
      "rules-2",
      "prompt-4",
    ]);
    expect(derivative).toMatchObject({
      automatedTranslation: true,
      verified: false,
      source: { revisionHash: "revision-7" },
      languagePair: { source: "en", target: "es" },
    });
  });
});
