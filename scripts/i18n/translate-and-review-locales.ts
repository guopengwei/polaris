#!/usr/bin/env tsx

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { DEFAULT_GEMINI_MODEL } from "../../app/lib/gemini/model";

import {
  getLanguageMetadata,
  KNOWN_LANGUAGE_CODES,
  resolveKnownLanguageCode,
} from "../../app/lib/i18n/config";
import { getMergedDictionary } from "../../app/lib/i18n/dictionaries.sync.server";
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
import { auditLocaleCoverage } from "./audit-locale-coverage";
import { preservesImmutableTokens } from "./translation-contracts";

const projectRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const cacheRoot = join(projectRoot, ".scratch/i18n-ai-review");
const TRANSLATION_PROMPT_VERSION = "complete-locales-v2";
const REVIEW_PROMPT_VERSION = "full-bilingual-review-v2-acknowledged";
const TRANSLATION_BATCH_SIZE = 120;
const REVIEW_BATCH_SIZE = 500;
const LOCALE_CONCURRENCY = 3;
const REVIEW_EVIDENCE_PATH = "config/i18n-ai-review-evidence.json";

type FlatLeaves = Record<string, string | number | boolean | null>;
type TranslationItem = { id: string; path: string; source: string };
type Correction = { id: string; text: string };
type LocaleReviewEvidence = {
  dictionarySha256: string;
  legalSha256: string;
  dictionaryReviewedItems: number;
  legalReviewedItems: number;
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

function parseEnvFile(contents: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const rawLine of contents.split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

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

function hashValue(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function completeShape(base: unknown, current: unknown): unknown {
  if (
    base === null ||
    typeof base === "string" ||
    typeof base === "number" ||
    typeof base === "boolean"
  ) {
    return typeof current === typeof base ? current : base;
  }
  if (Array.isArray(base)) {
    const currentArray = Array.isArray(current) ? current : [];
    return base.map((entry, index) =>
      completeShape(entry, currentArray[index]),
    );
  }
  if (typeof base === "object") {
    const currentObject =
      current && typeof current === "object"
        ? (current as Record<string, unknown>)
        : {};
    return Object.fromEntries(
      Object.entries(base).map(([key, entry]) => [
        key,
        completeShape(entry, currentObject[key]),
      ]),
    );
  }
  return base;
}

function pathTokens(path: string): Array<string | number> {
  return [...path.matchAll(/(?:^|\.)([^.[\]]+)|\[(\d+)\]/gu)].map((match) =>
    match[2] === undefined ? (match[1] ?? "") : Number(match[2]),
  );
}

function setPath(root: unknown, path: string, value: unknown): void {
  const tokens = pathTokens(path);
  let cursor = root as Record<string | number, unknown>;
  for (let index = 0; index < tokens.length - 1; index += 1) {
    cursor = cursor[tokens[index] ?? ""] as Record<string | number, unknown>;
  }
  cursor[tokens.at(-1) ?? ""] = value;
}

function stripIssueDetail(issue: string): string {
  return issue.replace(/: .*/u, "");
}

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{\{?([a-zA-Z0-9_]+)\}?\}/gu)]
    .map((match) => match[1] ?? "")
    .filter(Boolean)
    .sort();
}

function markupSignature(value: string): string[] {
  const html = [...value.matchAll(/<\/?([a-zA-Z0-9-]+)(?:\s[^>]*)?>/gu)].map(
    (match) => (match[0]?.startsWith("</") ? `/${match[1]}` : (match[1] ?? "")),
  );
  return [
    ...html,
    `links:${[...value.matchAll(/\[[^\]]+\]\([^)]+\)/gu)].length}`,
    `headings:${[...value.matchAll(/^#{1,6}\s/gmu)].length}`,
  ];
}

function preservesContracts(source: string, translated: string): boolean {
  return (
    JSON.stringify(placeholders(source)) ===
      JSON.stringify(placeholders(translated)) &&
    JSON.stringify(markupSignature(source)) ===
      JSON.stringify(markupSignature(translated)) &&
    preservesImmutableTokens(source, translated)
  );
}

function chunk<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function extractJsonObject(text: string): unknown {
  const trimmed = text
    .trim()
    .replace(/^```(?:json)?\s*/u, "")
    .replace(/```$/u, "");
  return JSON.parse(trimmed);
}

function parseCorrections(value: unknown): Correction[] {
  if (!value || typeof value !== "object") return [];
  const entries =
    (value as { translations?: unknown; corrections?: unknown }).translations ??
    (value as { corrections?: unknown }).corrections;
  if (!Array.isArray(entries)) return [];
  return entries.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const candidate = entry as Record<string, unknown>;
    return typeof candidate.id === "string" &&
      typeof candidate.text === "string"
      ? [{ id: candidate.id, text: candidate.text }]
      : [];
  });
}

function parseReviewedIds(value: unknown): string[] {
  if (!value || typeof value !== "object") return [];
  const reviewedIds = (value as { reviewedIds?: unknown }).reviewedIds;
  return Array.isArray(reviewedIds)
    ? reviewedIds.filter((id): id is string => typeof id === "string")
    : [];
}

async function cachedGenerate(options: {
  apiKey: string;
  model: string;
  cacheNamespace: string;
  prompt: string;
}): Promise<{ corrections: Correction[]; reviewedIds: string[] }> {
  const cacheKey = hash(
    `${options.model}\0${options.cacheNamespace}\0${options.prompt}`,
  );
  const cachePath = join(cacheRoot, `${cacheKey}.json`);
  try {
    const cached = JSON.parse(await readFile(cachePath, "utf8"));
    return {
      corrections: parseCorrections(cached),
      reviewedIds: parseReviewedIds(cached),
    };
  } catch {
    // Cache miss or invalid cache: call the model below.
  }

  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const responseText = await generateWithCurl({
        apiKey: options.apiKey,
        model: options.model,
        prompt:
          attempt === 1
            ? options.prompt
            : `${options.prompt}\n\nRETRY ${attempt}: The prior response was not valid JSON. Return strictly valid JSON with no comments or stray text.`,
      });
      const parsed = extractJsonObject(responseText);
      const corrections = parseCorrections(parsed);
      await mkdir(cacheRoot, { recursive: true });
      await writeFile(
        cachePath,
        `${JSON.stringify(parsed, null, 2)}\n`,
        "utf8",
      );
      return { corrections, reviewedIds: parseReviewedIds(parsed) };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Translation response failed JSON validation three times");
}

async function generateWithCurl(options: {
  apiKey: string;
  model: string;
  prompt: string;
}): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`;
  const body = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: options.prompt }] }],
    generationConfig: {
      maxOutputTokens: 65536,
      responseMimeType: "application/json",
      thinkingConfig: { thinkingLevel: "HIGH" },
    },
  });
  const secretDirectory = await mkdtemp(join(tmpdir(), "polaris-i18n-"));
  const headerPath = join(secretDirectory, "gemini-header.txt");
  await writeFile(headerPath, `x-goog-api-key: ${options.apiKey}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
  try {
    const response = await new Promise<string>((resolvePromise, reject) => {
      const child = spawn(
        "curl",
        [
          "--silent",
          "--show-error",
          "--fail-with-body",
          "--max-time",
          "180",
          "--request",
          "POST",
          "--header",
          "content-type: application/json",
          "--header",
          `@${headerPath}`,
          "--data-binary",
          "@-",
          url,
        ],
        { stdio: ["pipe", "pipe", "pipe"] },
      );
      const stdout: Buffer[] = [];
      const stderr: Buffer[] = [];
      child.stdout.on("data", (entry: Buffer) => stdout.push(entry));
      child.stderr.on("data", (entry: Buffer) => stderr.push(entry));
      child.on("error", reject);
      child.on("close", (code) => {
        const output = Buffer.concat(stdout).toString("utf8");
        if (code !== 0) {
          reject(
            new Error(
              `Gemini translation request failed (${code}): ${Buffer.concat(stderr).toString("utf8").slice(0, 500)} ${output.slice(0, 500)}`,
            ),
          );
          return;
        }
        resolvePromise(output);
      });
      child.stdin.end(body);
    });
    const parsed = JSON.parse(response) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = parsed.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim();
    if (!text) throw new Error("Gemini translation response contained no text");
    return text;
  } finally {
    await rm(secretDirectory, { recursive: true, force: true });
  }
}

function translationPrompt(
  language: LanguageCode,
  items: TranslationItem[],
): string {
  const metadata = getLanguageMetadata(language);
  return [
    `You are completing production healthcare software translations into ${metadata.label} (${metadata.nativeName}).`,
    'Return JSON only: {"translations":[{"id":"...","text":"..."}]}',
    "Translate every item. Preserve its id exactly.",
    "Translate diagnoses, staging, treatments, medical headings, safety explanations, consent, and legal prose accurately and naturally.",
    "Preserve immutable identifiers, product names, organization names, email addresses, URLs, standards, codes such as EGFR and NCT identifiers, citation keys, and verbatim source quotations.",
    "Preserve every {placeholder}, {{mustachePlaceholder}}, HTML tag, Markdown link target, and Markdown structure exactly.",
    "Do not add disclaimers, omit meaning, soften safety language, or return English merely because the source is clinical or technical.",
    `Prompt version: ${TRANSLATION_PROMPT_VERSION}`,
    JSON.stringify({ items }),
  ].join("\n\n");
}

function reviewPrompt(
  language: LanguageCode,
  items: Array<TranslationItem & { translation: string }>,
): string {
  const metadata = getLanguageMetadata(language);
  return [
    `Act as a meticulous bilingual healthcare, accessibility, and legal-copy reviewer for ${metadata.label} (${metadata.nativeName}).`,
    "Compare every English source with its translation.",
    'Return JSON only: {"reviewedIds":["every reviewed id"],"corrections":[{"id":"...","text":"corrected full translation"}]}',
    "reviewedIds must contain every input id exactly once, even when no correction is needed.",
    "Return an entry only when correction is necessary. Preserve ids exactly.",
    "Correct untranslated English, wrong meaning, unsafe clinical wording, incorrect legal meaning, grammar, terminology inconsistency, placeholders, HTML, and Markdown.",
    "Do not change immutable identifiers, product names, organization names, email addresses, URLs, standards, codes, citation keys, or verbatim quotations.",
    "A translation identical to English is acceptable only for a genuine immutable identifier or genuinely identical word in the target language.",
    `Prompt version: ${REVIEW_PROMPT_VERSION}`,
    JSON.stringify({ items }),
  ].join("\n\n");
}

async function translateItems(options: {
  apiKey: string;
  model: string;
  language: LanguageCode;
  namespace: string;
  items: TranslationItem[];
}): Promise<Map<string, string>> {
  const translated = new Map<string, string>();
  const itemsById = new Map(options.items.map((item) => [item.id, item]));
  const batches = chunk(options.items, TRANSLATION_BATCH_SIZE);
  for (const [index, batch] of batches.entries()) {
    console.log(
      `${options.language} ${options.namespace}: translating batch ${index + 1}/${batches.length}`,
    );
    const { corrections } = await cachedGenerate({
      apiKey: options.apiKey,
      model: options.model,
      cacheNamespace: `${TRANSLATION_PROMPT_VERSION}:${options.language}:${options.namespace}`,
      prompt: translationPrompt(options.language, batch),
    });
    for (const correction of corrections) {
      const item = itemsById.get(correction.id);
      if (item && preservesContracts(item.source, correction.text)) {
        translated.set(correction.id, correction.text);
      }
    }
  }
  let missing = options.items.filter((item) => !translated.has(item.id));
  for (const retryBatch of chunk(missing, 10)) {
    const { corrections } = await cachedGenerate({
      apiKey: options.apiKey,
      model: options.model,
      cacheNamespace: `${TRANSLATION_PROMPT_VERSION}:${options.language}:${options.namespace}:contract-retry`,
      prompt: `${translationPrompt(options.language, retryBatch)}\n\nSTRICT RETRY: A prior translation changed placeholders or markup. Copy every placeholder and markup token exactly, with the same spelling and multiplicity.`,
    });
    for (const correction of corrections) {
      const item = itemsById.get(correction.id);
      if (item && preservesContracts(item.source, correction.text)) {
        translated.set(correction.id, correction.text);
      }
    }
  }
  missing = options.items.filter((item) => !translated.has(item.id));
  if (missing.length > 0) {
    throw new Error(
      `${options.language} ${options.namespace}: model omitted ${missing.length} translations`,
    );
  }
  return translated;
}

async function reviewAllItems(options: {
  apiKey: string;
  model: string;
  language: LanguageCode;
  namespace: string;
  source: unknown;
  translated: unknown;
}): Promise<number> {
  const sourceLeaves = flatten(options.source);
  const translatedLeaves = flatten(options.translated);
  const items = Object.entries(sourceLeaves).flatMap(([path, source], index) =>
    typeof source === "string" && typeof translatedLeaves[path] === "string"
      ? [
          {
            id: String(index),
            path,
            source,
            translation: translatedLeaves[path] as string,
          },
        ]
      : [],
  );
  let correctionCount = 0;
  const batches = chunk(items, REVIEW_BATCH_SIZE);
  for (const [index, batch] of batches.entries()) {
    console.log(
      `${options.language} ${options.namespace}: reviewing batch ${index + 1}/${batches.length}`,
    );
    const reviewResults = [
      await cachedGenerate({
        apiKey: options.apiKey,
        model: options.model,
        cacheNamespace: `${REVIEW_PROMPT_VERSION}:${options.language}:${options.namespace}`,
        prompt: reviewPrompt(options.language, batch),
      }),
    ];
    const expectedIds = new Set(batch.map((item) => item.id));
    const acknowledgedIds = new Set<string>();
    const acknowledge = (reviewedIds: string[]) => {
      for (const id of reviewedIds) {
        if (expectedIds.has(id)) acknowledgedIds.add(id);
      }
    };
    acknowledge(reviewResults[0]?.reviewedIds ?? []);
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const missingItems = batch.filter(
        (item) => !acknowledgedIds.has(item.id),
      );
      if (missingItems.length === 0) break;
      const retryResult = await cachedGenerate({
        apiKey: options.apiKey,
        model: options.model,
        cacheNamespace: `${REVIEW_PROMPT_VERSION}:${options.language}:${options.namespace}:acknowledgement-retry-${attempt}`,
        prompt: `${reviewPrompt(options.language, missingItems)}\n\nSTRICT ACKNOWLEDGEMENT RETRY ${attempt}: This request contains only items that were not acknowledged previously. reviewedIds must list all ${missingItems.length} input ids exactly once. Do not omit unchanged items.`,
      });
      reviewResults.push(retryResult);
      acknowledge(retryResult.reviewedIds);
    }
    if (acknowledgedIds.size !== expectedIds.size) {
      const missingIds = batch
        .filter((item) => !acknowledgedIds.has(item.id))
        .map((item) => item.id);
      throw new Error(
        `${options.language} ${options.namespace}: review batch ${index + 1} did not acknowledge ${missingIds.length} item(s): ${missingIds.join(", ")}`,
      );
    }
    const byId = new Map(batch.map((item) => [item.id, item]));
    for (const { corrections } of reviewResults) {
      for (const correction of corrections) {
        const item = byId.get(correction.id);
        if (!item) continue;
        if (!preservesContracts(item.source, correction.text)) continue;
        setPath(options.translated, item.path, correction.text);
        correctionCount += 1;
      }
    }
  }
  return correctionCount;
}

function serializeDictionary(language: LanguageCode, value: unknown): string {
  const exportName = language === "zh-Hant" ? "zh_Hant" : language;
  return `import type { TranslationDictionary } from "../types";\n\nexport const ${exportName}: TranslationDictionary = ${JSON.stringify(value, null, 2)};\n`;
}

function serializeLegal(value: unknown): string {
  return `import type { LegalDocumentsContent } from "../legal-documents";\n\nexport const legalDocuments = ${JSON.stringify(value, null, 2)} satisfies LegalDocumentsContent;\n`;
}

async function processLocale(options: {
  apiKey: string;
  model: string;
  language: LanguageCode;
  apply: boolean;
  review: boolean;
}): Promise<LocaleReviewEvidence> {
  const { language } = options;
  const audit = await auditLocaleCoverage(language);
  const dictionary = completeShape(
    en,
    getMergedDictionary(language),
  ) as TranslationDictionary;
  const legal = completeShape(
    enLegal,
    legalDocumentsByLanguage[language],
  ) as typeof enLegal;
  const englishDictionary = flatten(en);
  const englishLegal = flatten(enLegal, "legal");
  const dictionaryPaths = new Set([
    ...audit.dictionary.missing,
    ...audit.dictionary.placeholderErrors.map(stripIssueDetail),
    ...audit.dictionary.markupErrors.map(stripIssueDetail),
    ...audit.dictionary.preservedIdentifierErrors.map(stripIssueDetail),
    ...audit.dictionary.exactEnglishLeakage,
  ]);
  const legalPaths = new Set([
    ...audit.legal.missing,
    ...audit.legal.placeholderErrors.map(stripIssueDetail),
    ...audit.legal.markupErrors.map(stripIssueDetail),
    ...audit.legal.preservedIdentifierErrors.map(stripIssueDetail),
    ...audit.legal.exactEnglishLeakage,
  ]);
  const dictionaryItems = [...dictionaryPaths].flatMap((path, index) => {
    const source = englishDictionary[path];
    return typeof source === "string"
      ? [{ id: String(index), path, source }]
      : [];
  });
  const legalItems = [...legalPaths].flatMap((path, index) => {
    const source = englishLegal[path];
    return typeof source === "string"
      ? [{ id: String(index), path, source }]
      : [];
  });

  const dictionaryTranslations = await translateItems({
    ...options,
    namespace: "dictionary-defects",
    items: dictionaryItems,
  });
  for (const item of dictionaryItems) {
    setPath(dictionary, item.path, dictionaryTranslations.get(item.id));
  }
  const legalTranslations = await translateItems({
    ...options,
    namespace: "legal-defects",
    items: legalItems,
  });
  for (const item of legalItems) {
    setPath(
      legal,
      item.path.replace(/^legal\./u, ""),
      legalTranslations.get(item.id),
    );
  }

  let corrections = 0;
  if (options.review) {
    corrections += await reviewAllItems({
      ...options,
      namespace: "dictionary",
      source: en,
      translated: dictionary,
    });
    corrections += await reviewAllItems({
      ...options,
      namespace: "legal",
      source: enLegal,
      translated: legal,
    });
  }

  const outputRoot = join(cacheRoot, "generated");
  await mkdir(outputRoot, { recursive: true });
  await writeFile(
    join(outputRoot, `${language}.dictionary.ts`),
    serializeDictionary(language, dictionary),
    "utf8",
  );
  await writeFile(
    join(outputRoot, `${language}.legal.ts`),
    serializeLegal(legal),
    "utf8",
  );
  if (options.apply) {
    await writeFile(
      join(projectRoot, `app/lib/i18n/locales/${language}.ts`),
      serializeDictionary(language, dictionary),
      "utf8",
    );
    await writeFile(
      join(projectRoot, `app/lib/i18n/legal-documents/${language}.ts`),
      serializeLegal(legal),
      "utf8",
    );
  }
  console.log(
    `${language}: completed ${dictionaryItems.length} dictionary fixes, ${legalItems.length} legal fixes, ${corrections} review corrections`,
  );
  return {
    dictionarySha256: hashValue(dictionary),
    legalSha256: hashValue(legal),
    dictionaryReviewedItems: Object.values(flatten(en)).filter(
      (value) => typeof value === "string",
    ).length,
    legalReviewedItems: Object.values(flatten(enLegal)).filter(
      (value) => typeof value === "string",
    ).length,
  };
}

async function runWithConcurrency<T>(
  values: T[],
  concurrency: number,
  worker: (value: T) => Promise<void>,
) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, values.length) }, async () => {
      while (next < values.length) {
        const index = next;
        next += 1;
        await worker(values[index] as T);
      }
    }),
  );
}

async function formatGeneratedFiles(languages: LanguageCode[]) {
  const files = languages.flatMap((language) => [
    `app/lib/i18n/locales/${language}.ts`,
    `app/lib/i18n/legal-documents/${language}.ts`,
  ]);
  await new Promise<void>((resolvePromise, reject) => {
    const child = spawn(
      "pnpm",
      ["exec", "biome", "format", "--write", ...files],
      {
        cwd: projectRoot,
        stdio: "inherit",
      },
    );
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`Biome formatter exited with code ${code}`));
    });
  });
}

async function main() {
  const fileEnv = parseEnvFile(
    await readFile(join(projectRoot, ".dev.vars"), "utf8"),
  );
  const apiKey = process.env.GEMINI_API_KEY ?? fileEnv.GEMINI_API_KEY;
  const model =
    process.env.GEMINI_MODEL ?? fileEnv.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL;
  if (!apiKey) throw new Error("GEMINI_API_KEY is required");
  const requestedFlag = process.argv.indexOf("--locale");
  const requestedManyFlag = process.argv.indexOf("--locales");
  const requested =
    requestedFlag >= 0
      ? resolveKnownLanguageCode(process.argv[requestedFlag + 1])
      : null;
  if (requestedFlag >= 0 && (!requested || requested === "en")) {
    throw new Error("--locale must name a non-English known locale");
  }
  const requestedMany =
    requestedManyFlag >= 0
      ? (process.argv[requestedManyFlag + 1] ?? "")
          .split(",")
          .map((value) => resolveKnownLanguageCode(value))
      : [];
  if (
    requestedManyFlag >= 0 &&
    (requestedMany.length === 0 ||
      requestedMany.some((language) => !language || language === "en"))
  ) {
    throw new Error(
      "--locales must be a comma-separated list of non-English known locales",
    );
  }
  const languages = requested
    ? [requested]
    : requestedMany.length > 0
      ? (requestedMany as LanguageCode[])
      : KNOWN_LANGUAGE_CODES.filter((language) => language !== "en");
  const evidence = new Map<LanguageCode, LocaleReviewEvidence>();
  await runWithConcurrency(languages, LOCALE_CONCURRENCY, async (language) => {
    evidence.set(
      language,
      await processLocale({
        apiKey,
        model,
        language,
        apply: process.argv.includes("--apply"),
        review: !process.argv.includes("--translate-only"),
      }),
    );
  });
  if (process.argv.includes("--apply")) {
    await formatGeneratedFiles(languages);
  }
  const allNonEnglishLocales = KNOWN_LANGUAGE_CODES.filter(
    (language) => language !== "en",
  );
  if (
    process.argv.includes("--apply") &&
    !process.argv.includes("--translate-only") &&
    languages.length === allNonEnglishLocales.length &&
    allNonEnglishLocales.every((language) => evidence.has(language))
  ) {
    await writeFile(
      join(projectRoot, REVIEW_EVIDENCE_PATH),
      `${JSON.stringify(
        {
          schemaVersion: 1,
          automatedBilingualReview: true,
          completedAt: new Date().toISOString(),
          translationPromptVersion: TRANSLATION_PROMPT_VERSION,
          reviewPromptVersion: REVIEW_PROMPT_VERSION,
          locales: Object.fromEntries(
            allNonEnglishLocales.map((language) => [
              language,
              evidence.get(language),
            ]),
          ),
        },
        null,
        2,
      )}\n`,
      "utf8",
    );
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main();
}
