import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  KNOWN_LANGUAGE_CODES,
  RELEASED_LANGUAGE_CODES,
} from "../../app/lib/i18n/config";
import { getMergedDictionary } from "../../app/lib/i18n/dictionaries.sync.server";
import { legalDocuments as enLegal } from "../../app/lib/i18n/legal-documents/en";
import { en } from "../../app/lib/i18n/locales/en";
import {
  I18N_GLOSSARIES,
  I18N_REVIEW_MANIFEST,
  I18N_SOURCE_REVISION,
  REQUIRED_I18N_REVIEW_SURFACES,
} from "../../config/i18n-review-manifest";

const projectRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

export const I18N_SOURCE_FILES = [
  "config/i18n-review-manifest.ts",
  "config/i18n-ai-review-evidence.json",
  "app/lib/i18n/TRANSLATION_PLAN.md",
  "app/lib/i18n/config.ts",
  "app/lib/i18n/dictionaries.sync.server.ts",
  "app/lib/i18n/dictionaries.ts",
  "app/lib/i18n/locales/en.ts",
  "app/lib/i18n/legal-documents/en.ts",
  "app/lib/i18n/language-names.ts",
  "app/lib/i18n/translated-derivative.ts",
  "app/lib/services/support-ai-report-translation.server.ts",
  "app/lib/services/trial-candidate-assessment-pdf.server.tsx",
  "app/lib/jobs/process-email-notifications.server.ts",
  "app/lib/i18n/server.ts",
  "app/lib/documents/structured-extraction.ts",
  "app/lib/assistant/prompts.ts",
  "workers/shared/language-guardrail.ts",
  "workers/guideline/prompts.ts",
  "workers/guideline/shared.ts",
  "workers/second-opinion/shared.ts",
  "workers/deep-search/gemini-grounding.ts",
  "workers/deep-search/index.ts",
  "workers/molecular-tumor-board/prompts.ts",
  "workers/molecular-tumor-board/index.ts",
  "workers/trial-matcher/prompts.ts",
  "workers/trial-matcher/engine.ts",
  "workers/doc/gemini.ts",
  "workers/pdf/data-loaders.ts",
  "config/i18n-exact-english-allowlist.json",
  "scripts/i18n/audit-locale-coverage.ts",
  "scripts/i18n/check-review-manifest.ts",
  "scripts/i18n/scan-hardcoded-strings.mjs",
  "scripts/i18n/translate-and-review-locales.ts",
  "scripts/i18n/translation-contracts.ts",
  "scripts/i18n/update-reviewed-allowlist.ts",
  ...KNOWN_LANGUAGE_CODES.filter((locale) => locale !== "en").map(
    (locale) => `app/lib/i18n/locales/${locale}.ts`,
  ),
  ...KNOWN_LANGUAGE_CODES.filter((locale) => locale !== "en").map(
    (locale) => `app/lib/i18n/legal-documents/${locale}.ts`,
  ),
] as const;

type ReviewEvidence = {
  schemaVersion: number;
  automatedBilingualReview: boolean;
  translationPromptVersion: string;
  reviewPromptVersion: string;
  locales: Record<
    string,
    {
      dictionarySha256: string;
      legalSha256: string;
      dictionaryReviewedItems: number;
      legalReviewedItems: number;
    }
  >;
};

function hashValue(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function countStrings(value: unknown): number {
  if (typeof value === "string") return 1;
  if (Array.isArray(value)) {
    return value.reduce((count, entry) => count + countStrings(entry), 0);
  }
  if (value && typeof value === "object") {
    return Object.values(value).reduce(
      (count, entry) => count + countStrings(entry),
      0,
    );
  }
  return 0;
}

export async function computeI18nSourceRevision(): Promise<string> {
  const hash = createHash("sha256");
  for (const sourceFile of I18N_SOURCE_FILES) {
    hash.update(sourceFile);
    hash.update("\0");
    const source = await readFile(join(projectRoot, sourceFile), "utf8");
    hash.update(
      sourceFile === "config/i18n-review-manifest.ts"
        ? source.replace(
            /(I18N_SOURCE_REVISION\s*=\s*)"[a-f0-9]+"/u,
            '$1"<computed>"',
          )
        : source,
    );
    hash.update("\0");
  }
  return hash.digest("hex");
}

export async function checkReviewManifest(): Promise<string[]> {
  const errors: string[] = [];
  const actualRevision = await computeI18nSourceRevision();
  const evidence = JSON.parse(
    await readFile(
      join(projectRoot, "config/i18n-ai-review-evidence.json"),
      "utf8",
    ),
  ) as ReviewEvidence;
  const knownLocales = [...KNOWN_LANGUAGE_CODES].sort();
  const manifestLocales = Object.keys(I18N_REVIEW_MANIFEST).sort();
  const glossaryLocales = Object.keys(I18N_GLOSSARIES).sort();

  if (JSON.stringify(manifestLocales) !== JSON.stringify(knownLocales)) {
    errors.push("Review manifest locale keys do not match the known catalog.");
  }
  if (JSON.stringify(glossaryLocales) !== JSON.stringify(knownLocales)) {
    errors.push("Glossary locale keys do not match the known catalog.");
  }
  if (I18N_SOURCE_REVISION !== actualRevision) {
    errors.push(
      `Source revision is stale: manifest=${I18N_SOURCE_REVISION} actual=${actualRevision}`,
    );
  }
  if (
    evidence.schemaVersion !== 1 ||
    evidence.automatedBilingualReview !== true ||
    evidence.translationPromptVersion !== "complete-locales-v2" ||
    evidence.reviewPromptVersion !== "full-bilingual-review-v2-acknowledged"
  ) {
    errors.push("AI review evidence uses an unsupported protocol.");
  }

  const expectedDictionaryItems = countStrings(en);
  const expectedLegalItems = countStrings(enLegal);
  for (const locale of KNOWN_LANGUAGE_CODES.filter(
    (language) => language !== "en",
  )) {
    const localeEvidence = evidence.locales[locale];
    if (!localeEvidence) {
      errors.push(`${locale}: AI review evidence is missing.`);
      continue;
    }
    const legalModule = (await import(
      pathToFileURL(
        join(projectRoot, `app/lib/i18n/legal-documents/${locale}.ts`),
      ).href
    )) as { legalDocuments: unknown };
    if (
      localeEvidence.dictionarySha256 !== hashValue(getMergedDictionary(locale))
    ) {
      errors.push(`${locale}: reviewed dictionary hash is stale.`);
    }
    if (localeEvidence.legalSha256 !== hashValue(legalModule.legalDocuments)) {
      errors.push(`${locale}: reviewed legal-document hash is stale.`);
    }
    if (localeEvidence.dictionaryReviewedItems !== expectedDictionaryItems) {
      errors.push(`${locale}: dictionary review item count is incomplete.`);
    }
    if (localeEvidence.legalReviewedItems !== expectedLegalItems) {
      errors.push(`${locale}: legal review item count is incomplete.`);
    }
  }

  const releasedFromManifest: string[] = [];
  for (const locale of KNOWN_LANGUAGE_CODES) {
    const review = I18N_REVIEW_MANIFEST[locale];
    if (!review) continue;
    if (review.sourceRevision !== I18N_SOURCE_REVISION) {
      errors.push(`${locale}: review source revision does not match manifest.`);
    }

    const surfaceKeys = Object.keys(review.surfaces).sort();
    const requiredKeys = [...REQUIRED_I18N_REVIEW_SURFACES].sort();
    if (JSON.stringify(surfaceKeys) !== JSON.stringify(requiredKeys)) {
      errors.push(`${locale}: review surfaces are incomplete.`);
    }

    const approved = REQUIRED_I18N_REVIEW_SURFACES.every((surface) => {
      const surfaceReview = review.surfaces[surface];
      if (surfaceReview.status === "approved" && !surfaceReview.evidence) {
        errors.push(
          `${locale}.${surface}: approval has no evidence reference.`,
        );
      }
      if (
        locale !== "en" &&
        surfaceReview.status === "approved" &&
        (!surfaceReview.requirement.startsWith("ai_bilingual_") ||
          !surfaceReview.evidence?.startsWith(
            `ai-bilingual:${locale}:${surface}:`,
          ))
      ) {
        errors.push(
          `${locale}.${surface}: AI approval evidence is not locale/surface scoped.`,
        );
      }
      return surfaceReview.status === "approved";
    });

    if (review.releaseStatus === "released") {
      releasedFromManifest.push(locale);
      if (!approved) {
        errors.push(`${locale}: released locale has pending review surfaces.`);
      }
    }

    if (!I18N_GLOSSARIES[locale].translateClinicalTerminology) {
      errors.push(`${locale}: glossary must translate clinical terminology.`);
    }
  }

  if (
    JSON.stringify(releasedFromManifest.sort()) !==
    JSON.stringify([...RELEASED_LANGUAGE_CODES].sort())
  ) {
    errors.push("Released locale config does not match the review manifest.");
  }

  return errors;
}

async function main() {
  const actualRevision = await computeI18nSourceRevision();
  if (process.argv.includes("--print-revision")) {
    console.log(actualRevision);
    return;
  }

  const errors = await checkReviewManifest();
  if (errors.length > 0) {
    console.error("i18n review manifest failed:");
    for (const error of errors) console.error(`- ${error}`);
    process.exitCode = 1;
    return;
  }

  console.log(
    `i18n review manifest passed (${KNOWN_LANGUAGE_CODES.length} known, ${RELEASED_LANGUAGE_CODES.length} released).`,
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main();
}
