import fs from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();

const INCLUDE_DIRS = [path.join(ROOT, "app")];

const EXCLUDE_PATH_PARTS = [
  `${path.sep}node_modules${path.sep}`,
  `${path.sep}build${path.sep}`,
  `${path.sep}app${path.sep}lib${path.sep}assistant${path.sep}prompts.ts`,
  `${path.sep}app${path.sep}lib${path.sep}i18n${path.sep}locales${path.sep}`,
  `${path.sep}app${path.sep}lib${path.sep}i18n${path.sep}config.ts`,
  `${path.sep}app${path.sep}lib${path.sep}i18n${path.sep}legal-documents.ts`,
  `${path.sep}app${path.sep}lib${path.sep}database${path.sep}`,
  `${path.sep}app${path.sep}lib${path.sep}hooks${path.sep}use-timeline-data.ts`,
  `${path.sep}app${path.sep}routes${path.sep}api${path.sep}`,
  `${path.sep}app${path.sep}routes${path.sep}__tests__${path.sep}`,
];

const ATTRIBUTE_NAME_WHITELIST = new Set([
  "alt",
  "aria-label",
  "caption",
  "confirmText",
  "description",
  "emptyMessage",
  "helpText",
  "label",
  "placeholder",
  "title",
]);

const OBJECT_PROPERTY_NAME_WHITELIST = new Set([
  "ariaLabel",
  "caption",
  "confirmText",
  "description",
  "emptyMessage",
  "helpText",
  "hint",
  "label",
  "placeholder",
  "subtitle",
  "title",
  "tooltip",
]);

function isExcludedFile(filePath) {
  return EXCLUDE_PATH_PARTS.some((part) => filePath.includes(part));
}

async function* walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const entryPath = path.join(dir, entry.name);
    if (isExcludedFile(entryPath)) continue;
    if (entry.isDirectory()) {
      yield* walk(entryPath);
      continue;
    }
    if (
      entry.isFile() &&
      (entryPath.endsWith(".tsx") ||
        (entryPath.endsWith(".ts") && !entryPath.endsWith(".d.ts")))
    ) {
      yield entryPath;
    }
  }
}

function getLineAndColumn(sourceFile, pos) {
  const { line, character } = sourceFile.getLineAndCharacterOfPosition(pos);
  return { line: line + 1, column: character + 1 };
}

function normalizeText(text) {
  return text.replaceAll(/\s+/g, " ").trim();
}

function looksUserFacing(text) {
  const normalized = normalizeText(text);
  if (!normalized) return false;
  const hasLetters = /\p{L}/u.test(normalized);
  const hasAsciiLetters = /[A-Za-z]/.test(normalized);
  if (!hasLetters) return false;
  if (normalized.length === 1) return false;
  if (normalized === "/3") return false;
  if (normalized.includes("://")) return false;
  if (/^\/[A-Za-z0-9/._-]+$/.test(normalized)) return false;
  if (hasAsciiLetters && !/\s/.test(normalized) && !/[a-z]/.test(normalized)) {
    return false;
  }
  return true;
}

function recordFinding(findings, filePath, sourceFile, pos, kind, text) {
  const normalized = normalizeText(text);
  if (!looksUserFacing(normalized)) return;

  const { line, column } = getLineAndColumn(sourceFile, pos);
  findings.push({
    file: path.relative(ROOT, filePath),
    line,
    column,
    kind,
    text: normalized,
  });
}

function visit(filePath, sourceFile) {
  /** @type {Array<{file:string,line:number,column:number,kind:string,text:string}>} */
  const findings = [];

  function recordTextLiteral(node, kind) {
    if (ts.isStringLiteral(node)) {
      recordFinding(
        findings,
        filePath,
        sourceFile,
        node.getStart(sourceFile),
        kind,
        node.text,
      );
    } else if (ts.isNoSubstitutionTemplateLiteral(node)) {
      recordFinding(
        findings,
        filePath,
        sourceFile,
        node.getStart(sourceFile),
        kind,
        node.text,
      );
    }
  }

  function walkNode(node) {
    if (ts.isJsxText(node)) {
      recordFinding(
        findings,
        filePath,
        sourceFile,
        node.getStart(sourceFile),
        "jsx-text",
        node.text,
      );
    }

    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(sourceFile);
      if (name.startsWith("data-")) return;
      if (!ATTRIBUTE_NAME_WHITELIST.has(name)) return;

      const initializer = node.initializer;
      if (!initializer) return;

      if (ts.isStringLiteral(initializer)) {
        recordTextLiteral(initializer, `jsx-attr:${name}`);
      } else if (ts.isJsxExpression(initializer) && initializer.expression) {
        recordTextLiteral(initializer.expression, `jsx-attr:${name}`);
      }
    }

    if (ts.isPropertyAssignment(node)) {
      const propertyName = ts.isIdentifier(node.name)
        ? node.name.text
        : ts.isStringLiteral(node.name)
          ? node.name.text
          : null;
      if (propertyName && OBJECT_PROPERTY_NAME_WHITELIST.has(propertyName)) {
        recordTextLiteral(node.initializer, `obj-prop:${propertyName}`);
      }
    }

    if (ts.isCallExpression(node)) {
      if (
        node.arguments.length > 0 &&
        (ts.isStringLiteral(node.arguments[0]) ||
          ts.isNoSubstitutionTemplateLiteral(node.arguments[0]))
      ) {
        const firstArg = node.arguments[0];
        const callee = node.expression;
        if (
          ts.isPropertyAccessExpression(callee) &&
          ts.isIdentifier(callee.expression) &&
          callee.expression.text === "toast" &&
          ["success", "error", "info", "message", "warning"].includes(
            callee.name.text,
          )
        ) {
          recordTextLiteral(firstArg, `toast.${callee.name.text}`);
        }
      }
    }

    ts.forEachChild(node, walkNode);
  }

  walkNode(sourceFile);

  const uniq = new Map();
  for (const finding of findings) {
    const key = `${finding.file}:${finding.line}:${finding.column}:${finding.kind}:${finding.text}`;
    uniq.set(key, finding);
  }
  return [...uniq.values()].sort((a, b) =>
    a.file === b.file ? a.line - b.line : a.file.localeCompare(b.file),
  );
}

async function main() {
  /** @type {Array<{file:string,line:number,column:number,kind:string,text:string}>} */
  const results = [];

  for (const dir of INCLUDE_DIRS) {
    for await (const filePath of walk(dir)) {
      const contents = await fs.readFile(filePath, "utf8");
      const scriptKind = filePath.endsWith(".tsx")
        ? ts.ScriptKind.TSX
        : ts.ScriptKind.TS;
      const sourceFile = ts.createSourceFile(
        filePath,
        contents,
        ts.ScriptTarget.Latest,
        true,
        scriptKind,
      );
      results.push(...visit(filePath, sourceFile));
    }
  }

  const ciMode = process.argv.includes("--ci");

  const byFile = new Map();
  for (const row of results) {
    const list = byFile.get(row.file) ?? [];
    list.push(row);
    byFile.set(row.file, list);
  }

  const files = [...byFile.keys()].sort();
  console.log("# Missing translations scan");
  console.log();
  console.log(`Generated: ${new Date().toISOString()}`);
  console.log();
  if (files.length === 0) {
    console.log("No likely hardcoded UI strings found.");
    return;
  }

  for (const file of files) {
    console.log(`## ${file}`);
    const rows = byFile.get(file) ?? [];
    for (const row of rows) {
      console.log(
        `- ${row.line}:${row.column} (${row.kind}) \`${row.text.replaceAll("`", "\\`")}\``,
      );
    }
    console.log();
  }

  if (ciMode && results.length > 0) {
    console.error(
      `Found ${results.length} hardcoded string(s) across ${files.length} file(s).`,
    );
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
