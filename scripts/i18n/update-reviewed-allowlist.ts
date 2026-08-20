#!/usr/bin/env tsx

import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { KNOWN_LANGUAGE_CODES } from "../../app/lib/i18n/config";
import type { LanguageCode } from "../../app/lib/i18n/types";
import {
  I18N_REVIEW_MANIFEST,
  I18N_SOURCE_REVISION,
  REQUIRED_I18N_REVIEW_SURFACES,
} from "../../config/i18n-review-manifest";
import { auditLocaleCoverage } from "./audit-locale-coverage";
import { checkReviewManifest } from "./check-review-manifest";

const projectRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const allowlistPath = join(
  projectRoot,
  "config/i18n-exact-english-allowlist.json",
);

type Entry = {
  path: string;
  category: string;
  reason: string;
  locales?: LanguageCode[];
};

export async function verifyReviewedAllowlist() {
  const allowlist = JSON.parse(await readFile(allowlistPath, "utf8")) as {
    schemaVersion: number;
    entries: Entry[];
  };
  const manifestErrors = await checkReviewManifest();
  if (manifestErrors.length > 0) {
    throw new Error(
      `Review manifest is not current: ${manifestErrors.join("; ")}`,
    );
  }
  const approvedScoped = new Set(
    allowlist.entries.flatMap((entry) =>
      (entry.locales ?? []).map((locale) => `${locale}:${entry.path}`),
    ),
  );
  const localesByPath = new Map<string, LanguageCode[]>();
  for (const locale of KNOWN_LANGUAGE_CODES.filter(
    (language) => language !== "en",
  )) {
    const review = I18N_REVIEW_MANIFEST[locale];
    const hasCurrentAiReview =
      review.sourceRevision === I18N_SOURCE_REVISION &&
      review.releaseStatus === "released" &&
      REQUIRED_I18N_REVIEW_SURFACES.every((surface) => {
        const evidence = review.surfaces[surface];
        return (
          evidence.status === "approved" &&
          evidence.evidence?.includes(`ai-bilingual:${locale}:${surface}:`)
        );
      });
    if (!hasCurrentAiReview) {
      throw new Error(`${locale}: current AI review evidence is incomplete`);
    }
    const audit = await auditLocaleCoverage(locale, { ignoreAllowlist: true });
    const residual = new Set([
      ...audit.dictionary.exactEnglishLeakage,
      ...audit.runtime.exactEnglishLeakage,
      ...audit.legal.exactEnglishLeakage,
    ]);
    for (const path of residual) {
      const globallyApproved = allowlist.entries.some(
        (entry) => !entry.locales && entry.path === path,
      );
      if (globallyApproved || approvedScoped.has(`${locale}:${path}`)) continue;
      localesByPath.set(path, [...(localesByPath.get(path) ?? []), locale]);
    }
  }
  if (localesByPath.size > 0) {
    const candidates = [...localesByPath.entries()]
      .slice(0, 20)
      .map(([path, locales]) => `${path} (${locales.join(", ")})`)
      .join("; ");
    throw new Error(
      `Unapproved exact-English candidates require item-level review: ${candidates}`,
    );
  }
  console.log(
    `Verified ${allowlist.entries.length} reviewed exact-English allowlist entries against current locale content and review evidence.`,
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await verifyReviewedAllowlist();
}
