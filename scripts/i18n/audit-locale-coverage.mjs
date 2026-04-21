#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(dirname(__filename)));
const localesDir = join(projectRoot, "app/lib/i18n/locales");

function unwrapExpression(node) {
  if (
    ts.isSatisfiesExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isTypeAssertionExpression(node)
  ) {
    return unwrapExpression(node.expression);
  }
  if (ts.isParenthesizedExpression(node)) {
    return unwrapExpression(node.expression);
  }
  return node;
}

function parseExpression(node) {
  const current = unwrapExpression(node);

  if (
    ts.isStringLiteral(current) ||
    ts.isNoSubstitutionTemplateLiteral(current)
  ) {
    return current.text;
  }

  if (ts.isNumericLiteral(current)) {
    return Number(current.text);
  }

  if (current.kind === ts.SyntaxKind.TrueKeyword) {
    return true;
  }

  if (current.kind === ts.SyntaxKind.FalseKeyword) {
    return false;
  }

  if (current.kind === ts.SyntaxKind.NullKeyword) {
    return null;
  }

  if (ts.isTemplateExpression(current)) {
    let value = current.head.text;
    for (const span of current.templateSpans) {
      value += "{}";
      value += span.literal.text;
    }
    return value;
  }

  if (
    ts.isPrefixUnaryExpression(current) &&
    current.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(current.operand)
  ) {
    return -Number(current.operand.text);
  }

  if (
    ts.isBinaryExpression(current) &&
    current.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    const left = parseExpression(current.left);
    const right = parseExpression(current.right);
    if (typeof left === "string" && typeof right === "string") {
      return left + right;
    }
  }

  if (ts.isArrayLiteralExpression(current)) {
    return current.elements.map((child) => parseExpression(child));
  }

  if (ts.isObjectLiteralExpression(current)) {
    const value = {};
    for (const property of current.properties) {
      if (!ts.isPropertyAssignment(property)) {
        throw new Error(
          `Unsupported property "${property.getText().slice(0, 80)}"`,
        );
      }
      const name =
        ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)
          ? property.name.text
          : property.name.getText();
      value[name] = parseExpression(property.initializer);
    }
    return value;
  }

  throw new Error(
    `Unsupported expression "${current.getText().slice(0, 120)}"`,
  );
}

function loadFirstVariableInitializer(filePath) {
  const sourceText = readFileSync(filePath, "utf8");
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );

  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) {
      continue;
    }
    for (const declaration of statement.declarationList.declarations) {
      if (ts.isIdentifier(declaration.name) && declaration.initializer) {
        return parseExpression(declaration.initializer);
      }
    }
  }

  throw new Error(`No variable initializer found in ${filePath}`);
}

function collectLeafPaths(value, path = "", paths = []) {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      collectLeafPaths(entry, `${path}[${index}]`, paths);
    });
    return paths;
  }

  if (value && typeof value === "object") {
    for (const [key, entry] of Object.entries(value)) {
      collectLeafPaths(entry, path ? `${path}.${key}` : key, paths);
    }
    return paths;
  }

  paths.push(path);
  return paths;
}

export function auditLocaleCoverage(language) {
  const baseFilePath = join(localesDir, "en.ts");
  const localeFilePath = join(localesDir, `${language}.ts`);
  const baseDictionary = loadFirstVariableInitializer(baseFilePath);
  const localeDictionary = loadFirstVariableInitializer(localeFilePath);

  const baseLeafPaths = collectLeafPaths(baseDictionary);
  const localeLeafPaths = new Set(collectLeafPaths(localeDictionary));
  const missingLeafPaths = baseLeafPaths.filter(
    (path) => !localeLeafPaths.has(path),
  );

  return {
    language,
    totalLeafCount: baseLeafPaths.length,
    translatedLeafCount: baseLeafPaths.length - missingLeafPaths.length,
    coveragePercent: Number(
      (
        ((baseLeafPaths.length - missingLeafPaths.length) /
          baseLeafPaths.length) *
        100
      ).toFixed(1),
    ),
    missingLeafPaths,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const languageIndex = args.indexOf("--lang");
  const language =
    languageIndex >= 0 ? args[languageIndex + 1]?.trim() : undefined;
  const json = args.includes("--json");

  if (!language) {
    const localeFiles = (await readdir(localesDir))
      .filter((file) => file.endsWith(".ts") && file !== "en.ts")
      .sort();
    const supported = localeFiles.map((file) => file.replace(/\.ts$/, ""));
    console.error(
      `Usage: node scripts/i18n/audit-locale-coverage.mjs --lang <${supported.join("|")}> [--json]`,
    );
    process.exitCode = 1;
    return;
  }

  const result = auditLocaleCoverage(language);

  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log(
    `${result.language}: ${result.translatedLeafCount}/${result.totalLeafCount} leaf translations (${result.coveragePercent}%)`,
  );

  if (result.missingLeafPaths.length === 0) {
    console.log("No missing leaf translations.");
    return;
  }

  console.log("Missing leaf translations:");
  for (const missingPath of result.missingLeafPaths) {
    console.log(`- ${missingPath}`);
  }
  process.exitCode = 1;
}

if (process.argv[1] === __filename) {
  await main();
}
