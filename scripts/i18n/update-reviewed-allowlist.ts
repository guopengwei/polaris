#!/usr/bin/env tsx

import { readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { KNOWN_LANGUAGE_CODES } from "../../app/lib/i18n/config";
import type { LanguageCode } from "../../app/lib/i18n/types";
import { auditLocaleCoverage } from "./audit-locale-coverage";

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

export async function verifyExactEnglishAllowlist() {
  const allowlist = JSON.parse(await readFile(allowlistPath, "utf8")) as {
    schemaVersion: number;
    entries: Entry[];
  };
  const allowedScoped = new Set(
    allowlist.entries.flatMap((entry) =>
      (entry.locales ?? []).map((locale) => `${locale}:${entry.path}`),
    ),
  );
  const localesByPath = new Map<string, LanguageCode[]>();
  for (const locale of KNOWN_LANGUAGE_CODES.filter(
    (language) => language !== "en",
  )) {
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
      if (globallyApproved || allowedScoped.has(`${locale}:${path}`)) continue;
      localesByPath.set(path, [...(localesByPath.get(path) ?? []), locale]);
    }
  }
  if (localesByPath.size > 0) {
    const candidates = [...localesByPath.entries()]
      .slice(0, 20)
      .map(([path, locales]) => `${path} (${locales.join(", ")})`)
      .join("; ");
    throw new Error(
      `Unallowlisted exact-English candidates require classification: ${candidates}`,
    );
  }
  console.log(
    `Verified ${allowlist.entries.length} exact-English allowlist entries against current locale content.`,
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await verifyExactEnglishAllowlist();
}
