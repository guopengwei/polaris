import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import ts from "typescript";

const ROOT = process.cwd();
const LOCALES_DIR = path.join(ROOT, "app", "lib", "i18n", "locales");

function parseArgs(argv) {
  const args = {
    lang: "sw",
    max: 100,
    mode: "strings",
  };

  for (let index = 0; index < argv.length; index++) {
    const token = argv[index];
    if (token === "--lang") {
      args.lang = argv[index + 1] ?? args.lang;
      index++;
      continue;
    }
    if (token === "--max") {
      const value = Number.parseInt(argv[index + 1] ?? "", 10);
      if (Number.isFinite(value)) {
        args.max = value;
      }
      index++;
      continue;
    }
    if (token === "--mode") {
      args.mode = argv[index + 1] ?? args.mode;
      index++;
    }
  }

  return args;
}

function readLocaleObjectLiteral(sourceFile, exportConstName) {
  /** @type {ts.ObjectLiteralExpression | null} */
  let found = null;

  sourceFile.forEachChild((node) => {
    if (found) return;
    if (!ts.isVariableStatement(node)) return;
    for (const decl of node.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name)) continue;
      if (decl.name.text !== exportConstName) continue;
      if (!decl.initializer) continue;

      let initializer = decl.initializer;
      if (
        ts.isAsExpression(initializer) ||
        ts.isSatisfiesExpression(initializer)
      ) {
        initializer = initializer.expression;
      }
      if (ts.isParenthesizedExpression(initializer)) {
        initializer = initializer.expression;
      }
      if (!ts.isObjectLiteralExpression(initializer)) continue;
      found = initializer;
      break;
    }
  });

  return found;
}

function propertyNameToString(name) {
  if (ts.isIdentifier(name)) return name.text;
  if (ts.isStringLiteral(name)) return name.text;
  if (ts.isNumericLiteral(name)) return name.text;
  return null;
}

function unwrapExpression(expr) {
  let current = expr;
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current)
  ) {
    current = ts.isParenthesizedExpression(current)
      ? current.expression
      : current.expression;
  }
  return current;
}

function isStringExpression(expr) {
  const value = unwrapExpression(expr);
  return ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value);
}

function collectStringPathsFromObject(obj, basePath = "") {
  /** @type {Set<string>} */
  const paths = new Set();

  for (const prop of obj.properties) {
    if (!ts.isPropertyAssignment(prop)) continue;
    const key = propertyNameToString(prop.name);
    if (!key) continue;

    const currentPath = basePath ? `${basePath}.${key}` : key;
    const value = unwrapExpression(prop.initializer);

    if (ts.isObjectLiteralExpression(value)) {
      for (const child of collectStringPathsFromObject(value, currentPath)) {
        paths.add(child);
      }
      continue;
    }

    if (ts.isArrayLiteralExpression(value)) {
      const allString = value.elements.every((el) => isStringExpression(el));
      if (allString) {
        for (let index = 0; index < value.elements.length; index++) {
          paths.add(`${currentPath}[${index}]`);
        }
      } else {
        paths.add(`${currentPath}[]`);
      }
      continue;
    }

    if (isStringExpression(value)) {
      paths.add(currentPath);
    }
  }

  return paths;
}

async function loadSourceFile(filePath) {
  const contents = await fs.readFile(filePath, "utf8");
  return ts.createSourceFile(
    filePath,
    contents,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const lang = args.lang;

  const enPath = path.join(LOCALES_DIR, "en.ts");
  const langPath = path.join(LOCALES_DIR, `${lang}.ts`);

  const enSourceFile = await loadSourceFile(enPath);
  const langSourceFile = await loadSourceFile(langPath);

  const enObject = readLocaleObjectLiteral(enSourceFile, "en");
  if (!enObject) {
    throw new Error(`Could not find exported const "en" in ${enPath}`);
  }

  const langExportName = lang === "zh-Hant" ? "zh_Hant" : lang;
  const langObject = readLocaleObjectLiteral(langSourceFile, langExportName);
  if (!langObject) {
    throw new Error(
      `Could not find exported const "${langExportName}" in ${langPath}`,
    );
  }

  const enStrings = collectStringPathsFromObject(enObject);
  const langStrings = collectStringPathsFromObject(langObject);

  const missing = [...enStrings].filter((key) => !langStrings.has(key)).sort();
  const present = [...langStrings].filter((key) => enStrings.has(key)).sort();

  console.log(`# Locale coverage: ${lang}`);
  console.log();
  console.log(`- Base strings: ${enStrings.size}`);
  console.log(`- ${lang} strings: ${langStrings.size}`);
  console.log(`- ${lang} present vs base: ${present.length}`);
  console.log(`- ${lang} missing vs base: ${missing.length}`);
  console.log();

  if (args.mode === "summary") {
    return;
  }

  if (missing.length === 0) {
    console.log("No missing string keys detected.");
    return;
  }

  console.log(`## Missing (first ${args.max})`);
  for (const key of missing.slice(0, args.max)) {
    console.log(`- ${key}`);
  }
  if (missing.length > args.max) {
    console.log();
    console.log(`…and ${missing.length - args.max} more`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
