#!/usr/bin/env tsx

import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import {
  KNOWN_LANGUAGE_CODES,
  RELEASED_LANGUAGE_CODES,
  resolveKnownLanguageCode,
} from "../../app/lib/i18n/config";
import {
  dictionaries,
  getMergedDictionary,
} from "../../app/lib/i18n/dictionaries.sync.server";
import { legalDocuments as arLegal } from "../../app/lib/i18n/legal-documents/ar";
import { legalDocuments as deLegal } from "../../app/lib/i18n/legal-documents/de";
import { legalDocuments as enLegal } from "../../app/lib/i18n/legal-documents/en";
import { legalDocuments as esLegal } from "../../app/lib/i18n/legal-documents/es";
import { legalDocuments as frLegal } from "../../app/lib/i18n/legal-documents/fr";
import { legalDocuments as idLegal } from "../../app/lib/i18n/legal-documents/id";
import { legalDocuments as jaLegal } from "../../app/lib/i18n/legal-documents/ja";
import { legalDocuments as koLegal } from "../../app/lib/i18n/legal-documents/ko";
import { legalDocuments as loLegal } from "../../app/lib/i18n/legal-documents/lo";
import { legalDocuments as msLegal } from "../../app/lib/i18n/legal-documents/ms";
import { legalDocuments as myLegal } from "../../app/lib/i18n/legal-documents/my";
import { legalDocuments as swLegal } from "../../app/lib/i18n/legal-documents/sw";
import { legalDocuments as thLegal } from "../../app/lib/i18n/legal-documents/th";
import { legalDocuments as viLegal } from "../../app/lib/i18n/legal-documents/vi";
import { legalDocuments as zhLegal } from "../../app/lib/i18n/legal-documents/zh";
import { legalDocuments as zhHantLegal } from "../../app/lib/i18n/legal-documents/zh-Hant";
import { en } from "../../app/lib/i18n/locales/en";
import type {
  LanguageCode,
  TranslationDictionary,
} from "../../app/lib/i18n/types";
import { extractImmutableTokens } from "./translation-contracts";

const projectRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

type FlatLeaves = Record<string, string | number | boolean | null>;
type Allowlist = {
  schemaVersion: number;
  entries: Array<{
    path: string;
    category: string;
    reason: string;
    locales?: LanguageCode[];
  }>;
};

const legalDocumentsByLanguage = {
  en: enLegal,
  ar: arLegal,
  de: deLegal,
  es: esLegal,
  fr: frLegal,
  id: idLegal,
  ja: jaLegal,
  ko: koLegal,
  lo: loLegal,
  ms: msLegal,
  my: myLegal,
  sw: swLegal,
  th: thLegal,
  vi: viLegal,
  zh: zhLegal,
  "zh-Hant": zhHantLegal,
} satisfies Record<LanguageCode, typeof enLegal>;

function flatten(
  value: unknown,
  path = "",
  output: FlatLeaves = {},
): FlatLeaves {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    output[path] = value;
    return output;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      flatten(entry, `${path}[${index}]`, output);
    });
    return output;
  }
  if (typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      flatten(entry, path ? `${path}.${key}` : key, output);
    }
  }
  return output;
}

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{\{?([a-zA-Z0-9_]+)\}?\}/g)]
    .map((match) => match[1] ?? "")
    .filter(Boolean)
    .sort();
}

function markupSignature(value: string): string[] {
  const html = [...value.matchAll(/<\/?([a-zA-Z0-9-]+)(?:\s[^>]*)?>/g)].map(
    (match) => (match[0]?.startsWith("</") ? `/${match[1]}` : (match[1] ?? "")),
  );
  const markdownLinks = [...value.matchAll(/\[[^\]]+\]\([^)]+\)/g)].length;
  const markdownHeadings = [...value.matchAll(/^#{1,6}\s/gm)].length;
  return [...html, `links:${markdownLinks}`, `headings:${markdownHeadings}`];
}

function compareLeaves(
  base: FlatLeaves,
  localized: FlatLeaves,
  allowlistedPaths: Set<string>,
) {
  const missing: string[] = [];
  const unknown: string[] = [];
  const placeholderErrors: string[] = [];
  const markupErrors: string[] = [];
  const preservedIdentifierErrors: string[] = [];
  const exactEnglishLeakage: string[] = [];

  for (const [path, baseValue] of Object.entries(base)) {
    if (!(path in localized)) {
      missing.push(path);
      continue;
    }
    const localizedValue = localized[path];
    if (typeof localizedValue !== typeof baseValue) {
      placeholderErrors.push(`${path}: value type changed`);
      continue;
    }
    if (typeof baseValue !== "string" || typeof localizedValue !== "string") {
      continue;
    }
    if (
      JSON.stringify(placeholders(localizedValue)) !==
      JSON.stringify(placeholders(baseValue))
    ) {
      placeholderErrors.push(`${path}: placeholder set changed`);
    }
    if (
      JSON.stringify(markupSignature(localizedValue)) !==
      JSON.stringify(markupSignature(baseValue))
    ) {
      markupErrors.push(`${path}: HTML/Markdown structure changed`);
    }
    if (
      JSON.stringify(extractImmutableTokens(localizedValue)) !==
      JSON.stringify(extractImmutableTokens(baseValue))
    ) {
      preservedIdentifierErrors.push(
        `${path}: immutable identifier set changed`,
      );
    }
    if (
      localizedValue === baseValue &&
      !allowlistedPaths.has(path) &&
      /\p{L}/u.test(baseValue)
    ) {
      exactEnglishLeakage.push(path);
    }
  }

  for (const path of Object.keys(localized)) {
    if (!(path in base)) unknown.push(path);
  }

  return {
    missing,
    unknown,
    placeholderErrors,
    markupErrors,
    preservedIdentifierErrors,
    exactEnglishLeakage,
  };
}

export function countCoverageIssues(
  issues: ReturnType<typeof compareLeaves>,
): number {
  return (
    issues.missing.length +
    issues.unknown.length +
    issues.placeholderErrors.length +
    issues.markupErrors.length +
    issues.preservedIdentifierErrors.length +
    issues.exactEnglishLeakage.length
  );
}

async function loadAllowlist(): Promise<Allowlist> {
  return JSON.parse(
    await readFile(
      join(projectRoot, "config/i18n-exact-english-allowlist.json"),
      "utf8",
    ),
  ) as Allowlist;
}

export async function auditLocaleCoverage(
  language: LanguageCode,
  options: { ignoreAllowlist?: boolean } = {},
) {
  const allowlist = await loadAllowlist();
  const allowlistedPaths = new Set(
    options.ignoreAllowlist
      ? []
      : allowlist.entries
          .filter((entry) => !entry.locales || entry.locales.includes(language))
          .map(({ path }) => path),
  );
  const baseDictionary = flatten(en);
  const ownedDictionary = flatten(dictionaries[language]);
  const runtimeDictionary = flatten(
    getMergedDictionary(language) as TranslationDictionary,
  );
  const baseLegal = flatten(enLegal, "legal");
  const localizedLegal = flatten(legalDocumentsByLanguage[language], "legal");
  const dictionary = compareLeaves(
    baseDictionary,
    ownedDictionary,
    allowlistedPaths,
  );
  const runtime = compareLeaves(
    baseDictionary,
    runtimeDictionary,
    allowlistedPaths,
  );
  const legal = compareLeaves(baseLegal, localizedLegal, allowlistedPaths);
  const issueCount =
    countCoverageIssues(dictionary) +
    countCoverageIssues(runtime) +
    countCoverageIssues(legal);

  return {
    language,
    released: RELEASED_LANGUAGE_CODES.includes(
      language as (typeof RELEASED_LANGUAGE_CODES)[number],
    ),
    sourceLeafCount: Object.keys(baseDictionary).length,
    ownedLeafCount: Object.keys(ownedDictionary).length,
    runtimeLeafCount: Object.keys(runtimeDictionary).length,
    legalLeafCount: Object.keys(localizedLegal).length,
    issueCount,
    dictionary,
    runtime,
    legal,
  };
}

function summarizeIssues(label: string, issues: string[]) {
  if (issues.length === 0) return;
  console.log(`  ${label}: ${issues.length}`);
  for (const issue of issues.slice(0, 8)) console.log(`    - ${issue}`);
  if (issues.length > 8) console.log(`    - ... ${issues.length - 8} more`);
}

async function main() {
  const languageFlag = process.argv.indexOf("--lang");
  const requested = languageFlag >= 0 ? process.argv[languageFlag + 1] : null;
  const requestedLanguage = requested
    ? resolveKnownLanguageCode(requested)
    : null;
  if (requested && !requestedLanguage) {
    console.error(`Unknown locale: ${requested}`);
    process.exitCode = 1;
    return;
  }
  const languages = requestedLanguage
    ? [requestedLanguage]
    : KNOWN_LANGUAGE_CODES.filter((language) => language !== "en");
  const results = await Promise.all(
    languages.map((language) => auditLocaleCoverage(language)),
  );

  const allowlist = await loadAllowlist();
  const englishLeaves = flatten(en);
  const staleAllowlist = allowlist.entries.flatMap((entry) => {
    if (!(entry.path in englishLeaves)) return [entry.path];
    const scopedLanguages = entry.locales?.filter((locale) =>
      languages.includes(locale),
    );
    if (entry.locales && (!scopedLanguages || scopedLanguages.length === 0)) {
      return [];
    }
    if (scopedLanguages) {
      return scopedLanguages.flatMap((language) =>
        flatten(dictionaries[language])[entry.path] ===
        englishLeaves[entry.path]
          ? []
          : [`${language}:${entry.path}`],
      );
    }
    return languages.some(
      (language) =>
        flatten(dictionaries[language])[entry.path] ===
        englishLeaves[entry.path],
    )
      ? []
      : [entry.path];
  });

  if (process.argv.includes("--json")) {
    console.log(JSON.stringify({ results, staleAllowlist }, null, 2));
  } else {
    for (const result of results) {
      const severity =
        result.issueCount > 0
          ? result.released
            ? "ERROR"
            : "PENDING"
          : result.released
            ? "RELEASED"
            : "READY";
      console.log(
        `${result.language}: ${severity}; ${result.ownedLeafCount}/${result.sourceLeafCount} owned dictionary leaves; ${result.issueCount} review issues`,
      );
      summarizeIssues(
        "exact English dictionary values",
        result.dictionary.exactEnglishLeakage,
      );
      summarizeIssues("missing dictionary values", result.dictionary.missing);
      summarizeIssues(
        "placeholder errors",
        result.dictionary.placeholderErrors,
      );
      summarizeIssues("markup errors", result.dictionary.markupErrors);
      summarizeIssues(
        "preserved identifier errors",
        result.dictionary.preservedIdentifierErrors,
      );
      summarizeIssues("runtime unknown values", result.runtime.unknown);
      summarizeIssues(
        "runtime placeholder errors",
        result.runtime.placeholderErrors,
      );
      summarizeIssues("runtime markup errors", result.runtime.markupErrors);
      summarizeIssues(
        "runtime preserved identifier errors",
        result.runtime.preservedIdentifierErrors,
      );
      summarizeIssues(
        "exact English runtime values",
        result.runtime.exactEnglishLeakage,
      );
      summarizeIssues("legal parity errors", [
        ...result.legal.missing,
        ...result.legal.unknown,
        ...result.legal.placeholderErrors,
        ...result.legal.markupErrors,
        ...result.legal.preservedIdentifierErrors,
      ]);
      summarizeIssues(
        "exact English legal values",
        result.legal.exactEnglishLeakage,
      );
    }
  }

  const releasedFailures = results.filter(
    (result) => result.released && result.issueCount > 0,
  );
  if (staleAllowlist.length > 0) {
    console.error(
      `Stale exact-English allowlist entries: ${staleAllowlist.join(", ")}`,
    );
  }
  if (releasedFailures.length > 0 || staleAllowlist.length > 0) {
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main();
}
