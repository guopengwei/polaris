import { writeFileSync } from "node:fs";
import { ar } from "../app/lib/i18n/locales/ar.js";
import { de } from "../app/lib/i18n/locales/de.js";
import { en } from "../app/lib/i18n/locales/en.js";
import { es } from "../app/lib/i18n/locales/es.js";
import { fr } from "../app/lib/i18n/locales/fr.js";
import { id } from "../app/lib/i18n/locales/id.js";
import { ja } from "../app/lib/i18n/locales/ja.js";
import { ko } from "../app/lib/i18n/locales/ko.js";
import { ms } from "../app/lib/i18n/locales/ms.js";
import { sw } from "../app/lib/i18n/locales/sw.js";
import { th } from "../app/lib/i18n/locales/th.js";
import { vi } from "../app/lib/i18n/locales/vi.js";
import { zh } from "../app/lib/i18n/locales/zh.js";
import { zh_Hant } from "../app/lib/i18n/locales/zh-Hant.js";

const locales: Record<string, Record<string, unknown>> = {
  ar,
  de,
  es,
  fr,
  id,
  ja,
  ko,
  ms,
  sw,
  th,
  vi,
  zh,
  zh_Hant,
};

function collectMissing(
  english: Record<string, unknown>,
  override: Record<string, unknown>,
  prefix: string,
  result: Record<string, string>,
) {
  for (const key of Object.keys(english)) {
    const enVal = english[key];
    const path = prefix ? `${prefix}.${key}` : key;

    // Skip arrays
    if (Array.isArray(enVal)) continue;

    if (typeof enVal === "object" && enVal !== null) {
      // Recurse into nested objects
      const overrideVal = override?.[key];
      collectMissing(
        enVal as Record<string, unknown>,
        typeof overrideVal === "object" &&
          overrideVal !== null &&
          !Array.isArray(overrideVal)
          ? (overrideVal as Record<string, unknown>)
          : {},
        path,
        result,
      );
    } else if (typeof enVal === "string") {
      // Leaf string — check if missing from override
      if (!(key in (override ?? {}))) {
        result[path] = enVal;
      }
    }
  }
}

const output: Record<string, Record<string, string>> = {};

for (const [code, locale] of Object.entries(locales)) {
  const missing: Record<string, string> = {};
  collectMissing(
    en as unknown as Record<string, unknown>,
    locale as unknown as Record<string, unknown>,
    "",
    missing,
  );
  if (Object.keys(missing).length > 0) {
    output[code] = missing;
  }
}

writeFileSync(
  "/tmp/missing-translations.json",
  JSON.stringify(output, null, 2),
);

// Summary
for (const [code, keys] of Object.entries(output)) {
  console.log(`${code}: ${Object.keys(keys).length} missing keys`);
}
console.log("\nWritten to /tmp/missing-translations.json");
