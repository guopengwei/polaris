#!/usr/bin/env tsx

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  KNOWN_LANGUAGE_CODES,
  RELEASED_LANGUAGE_CODES,
} from "../../app/lib/i18n/config";
import {
  I18N_GLOSSARIES,
  I18N_REVIEW_MANIFEST,
  I18N_SOURCE_REVISION,
  REQUIRED_I18N_REVIEW_SURFACES,
} from "../../config/i18n-review-manifest";

const projectRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

export const I18N_SOURCE_FILES = [
  "config/i18n-review-manifest.ts",
  "app/lib/i18n/TRANSLATION_PLAN.md",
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
  "app/lib/i18n/pricing-locales.ts",
  "scripts/i18n/audit-locale-coverage.ts",
  "scripts/i18n/scan-hardcoded-strings.mjs",
  ...KNOWN_LANGUAGE_CODES.filter((locale) => locale !== "en").map(
    (locale) => `app/lib/i18n/locales/${locale}.ts`,
  ),
  ...KNOWN_LANGUAGE_CODES.filter((locale) => locale !== "en").map(
    (locale) => `app/lib/i18n/legal-documents/${locale}.ts`,
  ),
] as const;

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
