import { describe, expect, it } from "vitest";

import {
  dictionaries,
  fallbackDictionary,
} from "~/lib/i18n/dictionaries.sync.server";
import type {
  TranslationDictionary,
  TranslationDictionaryOverride,
} from "~/lib/i18n/types";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") {
    return false;
  }
  return Object.getPrototypeOf(value) === Object.prototype;
}

function collectPlaceholders(text: string): Set<string> {
  const placeholders = new Set<string>();
  const pattern = /\{([a-zA-Z0-9_]+)\}/g;
  for (const match of text.matchAll(pattern)) {
    if (match[1]) {
      placeholders.add(match[1]);
    }
  }
  return placeholders;
}

function collectMustachePlaceholders(text: string): Set<string> {
  const placeholders = new Set<string>();
  const pattern = /\{\{([a-zA-Z0-9_]+)\}\}/g;
  for (const match of text.matchAll(pattern)) {
    if (match[1]) {
      placeholders.add(match[1]);
    }
  }
  return placeholders;
}

function expectSamePlaceholders(
  overrideText: string,
  baseText: string,
  path: string,
  mode: "equal" | "subset" | "none",
) {
  if (mode === "none") {
    return;
  }
  const overrideCurly = collectPlaceholders(overrideText);
  const baseCurly = collectPlaceholders(baseText);
  const overrideCurlyList = [...overrideCurly].sort();
  const baseCurlyList = [...baseCurly].sort();

  if (mode === "equal") {
    expect(overrideCurlyList, `Placeholder mismatch at ${path}`).toEqual(
      baseCurlyList,
    );

    const overrideMustache = collectMustachePlaceholders(overrideText);
    const baseMustache = collectMustachePlaceholders(baseText);
    expect(
      [...overrideMustache].sort(),
      `Mustache placeholder mismatch at ${path}`,
    ).toEqual([...baseMustache].sort());
    return;
  }

  for (const placeholder of overrideCurlyList) {
    expect(
      baseCurly.has(placeholder),
      `Unexpected placeholder "{${placeholder}}" at ${path}`,
    ).toBe(true);
  }

  const overrideMustache = collectMustachePlaceholders(overrideText);
  const baseMustache = collectMustachePlaceholders(baseText);
  for (const placeholder of overrideMustache) {
    expect(
      baseMustache.has(placeholder),
      `Unexpected mustache placeholder "{{${placeholder}}}" at ${path}`,
    ).toBe(true);
  }
}

function auditOverride({
  overrideValue,
  baseValue,
  path,
  errors,
  placeholderMode,
}: {
  overrideValue: unknown;
  baseValue: unknown;
  path: string;
  errors: string[];
  placeholderMode: "equal" | "subset" | "none";
}) {
  if (overrideValue === undefined) {
    return;
  }

  if (typeof overrideValue === "string") {
    if (typeof baseValue !== "string") {
      errors.push(
        `${path}: override is string but base is ${typeof baseValue}`,
      );
      return;
    }
    expectSamePlaceholders(overrideValue, baseValue, path, placeholderMode);
    return;
  }

  if (typeof overrideValue === "number" || typeof overrideValue === "boolean") {
    if (typeof baseValue !== typeof overrideValue) {
      errors.push(
        `${path}: override is ${typeof overrideValue} but base is ${typeof baseValue}`,
      );
    }
    return;
  }

  if (Array.isArray(overrideValue)) {
    if (!Array.isArray(baseValue)) {
      errors.push(`${path}: override is array but base is not array`);
      return;
    }
    for (let index = 0; index < overrideValue.length; index++) {
      auditOverride({
        overrideValue: overrideValue[index],
        baseValue: baseValue[index],
        path: `${path}[${index}]`,
        errors,
        placeholderMode,
      });
    }
    return;
  }

  if (isPlainObject(overrideValue)) {
    if (!isPlainObject(baseValue)) {
      errors.push(`${path}: override is object but base is not object`);
      return;
    }
    for (const [key, childOverride] of Object.entries(overrideValue)) {
      if (!(key in baseValue)) {
        errors.push(`${path}.${key}: unknown key (not in en.ts)`);
        continue;
      }
      auditOverride({
        overrideValue: childOverride,
        baseValue: baseValue[key],
        path: `${path}.${key}`,
        errors,
        placeholderMode,
      });
    }
    return;
  }

  errors.push(`${path}: unsupported value type`);
}

describe("i18n locale overrides", () => {
  it("stay within the en.ts dictionary shape and preserve placeholders", () => {
    const baseDictionary: TranslationDictionary = fallbackDictionary;

    const errors: string[] = [];
    for (const [languageCode, override] of Object.entries(dictionaries)) {
      if (languageCode === "en") {
        continue;
      }

      auditOverride({
        overrideValue: override as TranslationDictionaryOverride,
        baseValue: baseDictionary,
        path: languageCode,
        errors,
        placeholderMode: languageCode === "sw" ? "equal" : "subset",
      });
    }

    expect(errors).toEqual([]);
  });
});
