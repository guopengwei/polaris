#!/usr/bin/env node

import { readdir, readFile } from "node:fs/promises";
import { dirname, extname, join, relative, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(dirname(__filename)));

const SCAN_ROOTS = [join(projectRoot, "app"), join(projectRoot, "workers")];

const SUPPORTED_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx"]);

const IGNORE_COMMENT = "i18n-scan-ignore";
const IGNORE_NEXT_LINE_COMMENT = "i18n-scan-ignore-next-line";

const USER_FACING_JSX_ATTRIBUTES = new Set([
  "aria-label",
  "aria-description",
  "aria-roledescription",
  "title",
  "placeholder",
  "alt",
  "caption",
  "description",
  "emptyMessage",
  "errorMessage",
  "helperText",
  "label",
  "successMessage",
  "tooltip",
]);

const USER_FACING_CALLS = new Set([
  "alert",
  "confirm",
  "prompt",
  "toast",
  "toast.custom",
  "toast.error",
  "toast.info",
  "toast.loading",
  "toast.message",
  "toast.promise",
  "toast.success",
  "toast.warning",
  "window.alert",
  "window.confirm",
  "window.prompt",
]);

const USER_FACING_META_KEYS = new Set(["title", "description"]);
const USER_FACING_OBJECT_KEYS = new Set([
  "error",
  "heading",
  "html",
  "message",
  "missing_information",
  "rationale",
  "subject",
  "text",
]);

const CODE_LIKE_LITERAL_PATTERNS = [
  /^https?:\/\//i,
  /^mailto:/i,
  /^tel:/i,
  /^\/?[a-z0-9._-]+(?:\/[a-z0-9._-]+)+$/i,
  /^\.?\.\//,
  /^#[0-9a-f]{3,8}$/i,
  /^\d+[hdwm]$/i,
  /^[A-Z0-9_]{2,}$/,
  /^[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+$/,
  /^text-[a-z0-9-]+$/,
  /^(?:Helvetica|Times|Courier)(?:-[A-Za-z]+)?$/,
  /^[yMdHhmsSaE.,/\s-]+$/,
];

function normalizeText(text) {
  return text.replace(/\s+/g, " ").trim();
}

function truncate(text, max = 120) {
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 3)}...`;
}

function getPropertyNameText(nameNode, sourceFile) {
  if (ts.isIdentifier(nameNode) || ts.isStringLiteral(nameNode)) {
    return nameNode.text;
  }

  if (ts.isComputedPropertyName(nameNode)) {
    return nameNode.getText(sourceFile);
  }

  return nameNode.getText(sourceFile);
}

function getCalleeText(expression) {
  if (ts.isIdentifier(expression)) {
    return expression.text;
  }

  if (ts.isPropertyAccessExpression(expression)) {
    const left = getCalleeText(expression.expression);
    if (!left) {
      return expression.name.text;
    }
    return `${left}.${expression.name.text}`;
  }

  return "";
}

function findAncestor(node, matcher) {
  let current = node.parent;

  while (current) {
    if (matcher(current)) {
      return current;
    }
    current = current.parent;
  }

  return null;
}

function isNodeWithin(node, container) {
  return node.pos >= container.pos && node.end <= container.end;
}

function isInsideJsxAttribute(node) {
  return findAncestor(node, (ancestor) => ts.isJsxAttribute(ancestor));
}

function unwrapParenthesized(expression) {
  if (ts.isParenthesizedExpression(expression)) {
    return unwrapParenthesized(expression.expression);
  }
  return expression;
}

function isStringLikeNode(node) {
  return (
    ts.isStringLiteral(node) ||
    ts.isNoSubstitutionTemplateLiteral(node) ||
    ts.isTemplateExpression(node)
  );
}

function isScriptOrStyleJsxExpression(node) {
  const jsxElement = findAncestor(node, (ancestor) =>
    ts.isJsxElement(ancestor),
  );
  if (!jsxElement) {
    return false;
  }

  const tagName = jsxElement.openingElement.tagName.getText();
  return tagName === "script" || tagName === "style";
}

function isInsideMetaFunction(node) {
  const declaration = findAncestor(node, (ancestor) => {
    if (ts.isFunctionDeclaration(ancestor)) {
      return ancestor.name?.text === "meta";
    }

    if (ts.isVariableDeclaration(ancestor)) {
      if (!ts.isIdentifier(ancestor.name)) {
        return false;
      }
      return ancestor.name.text === "meta";
    }

    return false;
  });

  if (!declaration) {
    return false;
  }

  const exportAncestor = findAncestor(declaration, (ancestor) => {
    if (ts.isVariableStatement(ancestor)) {
      return (
        (ts.getCombinedModifierFlags(ancestor) & ts.ModifierFlags.Export) > 0
      );
    }
    if (ts.isFunctionDeclaration(ancestor)) {
      return (
        (ts.getCombinedModifierFlags(ancestor) & ts.ModifierFlags.Export) > 0
      );
    }
    return false;
  });

  return Boolean(exportAncestor);
}

function hasLetters(text) {
  return /\p{L}/u.test(text);
}

function looksLikeTailwindClassList(text) {
  if (text.includes("{") || text.includes("}")) {
    return false;
  }

  const tokens = text.split(" ").filter(Boolean);
  if (tokens.length === 0) {
    return false;
  }

  const isClassToken = (token) => /^[a-z0-9:[\]().%_/-]+$/i.test(token);
  if (!tokens.every(isClassToken)) {
    return false;
  }

  if (!tokens.every((token) => token === token.toLowerCase())) {
    return false;
  }

  const utilityTokenCount = tokens.filter(
    (token) => token.includes("-") || token.includes(":"),
  ).length;

  return utilityTokenCount >= 2;
}

function isLikelyUserFacingText(rawText) {
  const text = normalizeText(rawText);

  if (!text || text.length < 2) {
    return false;
  }

  if (!hasLetters(text)) {
    return false;
  }

  const withoutPlaceholders = text
    .replaceAll(/\{[a-zA-Z0-9_]+\}/g, "")
    .replaceAll("{}", "")
    .trim();

  if (!hasLetters(withoutPlaceholders)) {
    return false;
  }

  if (looksLikeTailwindClassList(text)) {
    return false;
  }

  for (const pattern of CODE_LIKE_LITERAL_PATTERNS) {
    if (pattern.test(text)) {
      return false;
    }
  }

  return true;
}

function getIgnoredLines(sourceText) {
  const ignoredLines = new Map();
  const lines = sourceText.split(/\r?\n/u);

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? "";

    if (line.includes(IGNORE_NEXT_LINE_COMMENT)) {
      ignoredLines.set(index + 2, index + 1);
      continue;
    }

    if (line.includes(IGNORE_COMMENT)) {
      ignoredLines.set(index + 1, index + 1);
    }
  }

  return ignoredLines;
}

export function shouldSkipSourceFile(filePath) {
  const extension = extname(filePath);
  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    return true;
  }

  const relativePath = relative(projectRoot, filePath).replaceAll("\\", "/");

  if (
    relativePath.startsWith("app/lib/i18n/locales/") ||
    relativePath.startsWith("app/lib/i18n/legal-documents/")
  ) {
    return true;
  }

  return false;
}

async function collectSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await collectSourceFiles(fullPath)));
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    if (shouldSkipSourceFile(fullPath)) {
      continue;
    }

    files.push(fullPath);
  }

  return files;
}

function objectHasTemplateFields(propertyAssignment, sourceFile) {
  const objectLiteral = findAncestor(propertyAssignment, (ancestor) =>
    ts.isObjectLiteralExpression(ancestor),
  );
  if (!objectLiteral) return false;
  return objectLiteral.properties.some((property) => {
    if (!ts.isPropertyAssignment(property)) return false;
    const key = getPropertyNameText(property.name, sourceFile);
    return key === "subject" || key === "html";
  });
}

function classifyLiteralNode(node, sourceFile, projectRelativePath) {
  const jsxAttribute = isInsideJsxAttribute(node);
  if (jsxAttribute) {
    // Care Space supplies English, Chinese and Arabic together via useCopy.
    // Only the three translated arguments are exempt, never the whole prop.
    const call = node.parent;
    if (
      projectRelativePath.startsWith("app/v2/") &&
      ts.isCallExpression(call) &&
      getCalleeText(call.expression) === "t" &&
      call.arguments.length === 3 &&
      call.arguments.every(
        (arg) => ts.isStringLiteralLike(arg) && arg.text.trim(),
      ) &&
      /\buseCopy\(\)/.test(sourceFile.text)
    )
      return null;
    const attributeName = jsxAttribute.name.getText(sourceFile);

    if (!USER_FACING_JSX_ATTRIBUTES.has(attributeName)) {
      return null;
    }

    const initializer = jsxAttribute.initializer;
    if (!initializer) {
      return null;
    }

    if (initializer === node || isNodeWithin(node, initializer)) {
      return {
        context: "jsx-attribute",
        detail: attributeName,
      };
    }

    if (ts.isJsxExpression(initializer) && initializer.expression === node) {
      return {
        context: "jsx-attribute",
        detail: attributeName,
      };
    }

    return null;
  }

  const newExpression = findAncestor(node, (ancestor) =>
    ts.isNewExpression(ancestor),
  );
  if (
    newExpression &&
    getCalleeText(newExpression.expression) === "Response" &&
    newExpression.arguments?.[0] &&
    isNodeWithin(node, newExpression.arguments[0])
  ) {
    const responseText = normalizeText(node.text ?? node.getText(sourceFile));
    if (/^[a-z][a-z0-9_]*$/u.test(responseText)) {
      return null;
    }
    return {
      context: "response-body",
      detail: "Response",
    };
  }

  const callExpression = findAncestor(node, (ancestor) =>
    ts.isCallExpression(ancestor),
  );

  if (callExpression) {
    const callee = getCalleeText(callExpression.expression);
    if (USER_FACING_CALLS.has(callee)) {
      for (const argument of callExpression.arguments) {
        const unwrappedArgument = unwrapParenthesized(argument);
        if (
          unwrappedArgument === node ||
          isNodeWithin(node, unwrappedArgument)
        ) {
          return {
            context: "call-expression",
            detail: callee,
          };
        }

        if (ts.isConditionalExpression(unwrappedArgument)) {
          const whenTrue = unwrapParenthesized(unwrappedArgument.whenTrue);
          const whenFalse = unwrapParenthesized(unwrappedArgument.whenFalse);
          if (whenTrue === node || whenFalse === node) {
            return {
              context: "call-expression",
              detail: callee,
            };
          }
        }
      }

      return null;
    }
  }

  const jsxExpression = findAncestor(node, (ancestor) =>
    ts.isJsxExpression(ancestor),
  );

  if (jsxExpression) {
    if (isScriptOrStyleJsxExpression(jsxExpression)) {
      return null;
    }

    const expression = jsxExpression.expression;
    if (!expression) {
      return null;
    }

    const unwrappedExpression = unwrapParenthesized(expression);

    if (unwrappedExpression === node) {
      if (isStringLikeNode(unwrappedExpression)) {
        return {
          context: "jsx-expression",
          detail: "text",
        };
      }
      return null;
    }

    if (ts.isConditionalExpression(unwrappedExpression)) {
      const whenTrue = unwrapParenthesized(unwrappedExpression.whenTrue);
      const whenFalse = unwrapParenthesized(unwrappedExpression.whenFalse);
      if (whenTrue === node || whenFalse === node) {
        if (isStringLikeNode(node)) {
          return {
            context: "jsx-expression",
            detail: "conditional",
          };
        }
      }
    }
  }

  const propertyAssignment = findAncestor(node, (ancestor) =>
    ts.isPropertyAssignment(ancestor),
  );

  if (propertyAssignment) {
    if (!isNodeWithin(node, propertyAssignment.initializer)) {
      return null;
    }

    const key = getPropertyNameText(propertyAssignment.name, sourceFile);

    if (USER_FACING_META_KEYS.has(key)) {
      if (!isInsideMetaFunction(node)) {
        return null;
      }

      return {
        context: "meta",
        detail: key,
      };
    }

    if (!USER_FACING_OBJECT_KEYS.has(key)) {
      return null;
    }

    if (key === "error" || key === "message") {
      if (!projectRelativePath.startsWith("app/routes/api")) {
        return null;
      }
    }

    if (
      key === "text" &&
      !objectHasTemplateFields(propertyAssignment, sourceFile)
    ) {
      return null;
    }

    return {
      context: "object-property",
      detail: key,
    };
  }

  return null;
}

function extractTemplateText(node) {
  const parts = [node.head.text];
  for (const span of node.templateSpans) {
    parts.push("{}");
    parts.push(span.literal.text);
  }
  return parts.join("");
}

function getFindingPosition(sourceFile, node) {
  const start = node.getStart(sourceFile);
  const { line, character } = sourceFile.getLineAndCharacterOfPosition(start);
  return {
    line: line + 1,
    column: character + 1,
  };
}

function getScriptKind(sourceFilePath) {
  switch (extname(sourceFilePath)) {
    case ".ts":
      return ts.ScriptKind.TS;
    case ".js":
      return ts.ScriptKind.JS;
    case ".jsx":
      return ts.ScriptKind.JSX;
    default:
      return ts.ScriptKind.TSX;
  }
}

export function scanSourceText({
  sourceText,
  sourceFilePath,
  projectRelativePath,
}) {
  const sourceFile = ts.createSourceFile(
    sourceFilePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    getScriptKind(sourceFilePath),
  );

  const ignoredLines = getIgnoredLines(sourceText);
  const usedIgnoredLines = new Set();
  const findings = [];
  const dedupe = new Set();

  function pushFinding({ node, rawText, context, detail }) {
    const text = normalizeText(rawText);
    if (!isLikelyUserFacingText(text)) {
      return;
    }

    if (/^[a-z][a-z0-9]*[_:-][a-z0-9_:-]*$/.test(text)) {
      return;
    }

    if (
      (context === "jsx-attribute" || context === "object-property") &&
      /^[a-z][a-z0-9-]*$/.test(text)
    ) {
      return;
    }

    const { line, column } = getFindingPosition(sourceFile, node);

    if (ignoredLines.has(line)) {
      usedIgnoredLines.add(line);
      return;
    }

    const key = `${line}:${column}:${text}`;
    if (dedupe.has(key)) {
      return;
    }
    dedupe.add(key);

    findings.push({
      filePath: projectRelativePath,
      line,
      column,
      context,
      detail,
      text,
    });
  }

  function visit(node) {
    if (ts.isJsxText(node)) {
      pushFinding({
        node,
        rawText: node.getText(sourceFile),
        context: "jsx-text",
        detail: "children",
      });
    }

    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const classification = classifyLiteralNode(
        node,
        sourceFile,
        projectRelativePath,
      );
      if (classification) {
        pushFinding({
          node,
          rawText: node.text,
          context: classification.context,
          detail: classification.detail,
        });
      }
    }

    if (ts.isTemplateExpression(node)) {
      const classification = classifyLiteralNode(
        node,
        sourceFile,
        projectRelativePath,
      );
      if (classification) {
        pushFinding({
          node,
          rawText: extractTemplateText(node),
          context: classification.context,
          detail: classification.detail,
        });
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  for (const [targetLine, commentLine] of ignoredLines) {
    if (usedIgnoredLines.has(targetLine)) continue;
    findings.push({
      filePath: projectRelativePath,
      line: commentLine,
      column: 1,
      context: "allowlist",
      detail: "stale-ignore",
      text: `Unused ${targetLine === commentLine ? IGNORE_COMMENT : IGNORE_NEXT_LINE_COMMENT}`,
    });
  }

  return findings;
}

function parseCliOptions(argv) {
  const options = {
    json: false,
    maxFindings: Number.POSITIVE_INFINITY,
  };

  for (const argument of argv) {
    if (argument === "--json") {
      options.json = true;
      continue;
    }

    if (argument.startsWith("--max-findings=")) {
      const value = Number(argument.split("=")[1]);
      if (Number.isFinite(value) && value > 0) {
        options.maxFindings = value;
      }
    }
  }

  return options;
}

export async function runI18nScan(
  cliOptions = parseCliOptions(process.argv.slice(2)),
) {
  const sourceFiles = [];
  for (const scanRoot of SCAN_ROOTS) {
    sourceFiles.push(...(await collectSourceFiles(scanRoot)));
  }
  const findings = [];

  for (const sourceFilePath of sourceFiles) {
    const sourceText = await readFile(sourceFilePath, "utf8");
    const projectRelativePath = relative(
      projectRoot,
      sourceFilePath,
    ).replaceAll("\\", "/");

    const fileFindings = scanSourceText({
      sourceText,
      sourceFilePath,
      projectRelativePath,
    });

    findings.push(...fileFindings);

    if (findings.length >= cliOptions.maxFindings) {
      break;
    }
  }

  findings.sort((a, b) => {
    if (a.filePath !== b.filePath) {
      return a.filePath.localeCompare(b.filePath);
    }
    if (a.line !== b.line) {
      return a.line - b.line;
    }
    return a.column - b.column;
  });

  if (cliOptions.json) {
    process.stdout.write(`${JSON.stringify(findings, null, 2)}\n`);
  } else if (findings.length === 0) {
    console.log("✅ i18n scan passed. No hardcoded user-facing strings found.");
  } else {
    console.error(
      `❌ i18n scan found ${findings.length} hardcoded string${findings.length === 1 ? "" : "s"}.`,
    );
    console.error("");

    for (const finding of findings) {
      const location = `${finding.filePath}:${finding.line}:${finding.column}`;
      const label = `${finding.context}${finding.detail ? `/${finding.detail}` : ""}`;
      console.error(`- ${location} [${label}]`);
      console.error(`  "${truncate(finding.text)}"`);
      console.error("");
    }

    console.error("Use useTranslations()/formatTranslation() for UI copy.");
    console.error(
      `Add // ${IGNORE_COMMENT} on the same line or // ${IGNORE_NEXT_LINE_COMMENT} on the previous line to suppress intentional literals.`,
    );
  }

  return {
    findings,
    passed: findings.length === 0,
  };
}

function isMainModule() {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  return resolve(entry) === __filename;
}

if (isMainModule()) {
  runI18nScan()
    .then(({ passed }) => {
      if (!passed) {
        process.exitCode = 1;
      }
    })
    .catch((error) => {
      console.error("Failed to run i18n scan", error);
      process.exitCode = 1;
    });
}
