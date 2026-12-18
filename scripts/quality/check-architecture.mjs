import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { cyclicEdges, sourceGraph, walk } from "./ts-source-graph.mjs";

const catalogAt = (root) =>
  JSON.parse(
    fs.readFileSync(path.join(root, "config/architecture.json"), "utf8"),
  );
const edgeKey = (e) => `${e.from} -> ${e.to} [${e.kind}]`;
const production = (file) => /^(app|workers)\//.test(file);

function member(node) {
  if (ts.isPropertyAccessExpression(node))
    return { receiver: node.expression, name: node.name.text };
  if (
    ts.isElementAccessExpression(node) &&
    ts.isStringLiteralLike(node.argumentExpression)
  )
    return { receiver: node.expression, name: node.argumentExpression.text };
}

function declaration(node, checker) {
  return checker.getSymbolAtLocation(node)?.valueDeclaration;
}

function localTarget(node, checker, seen = new Set()) {
  if (!node || seen.has(node)) return node;
  seen.add(node);
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isNonNullExpression(node)
  )
    return localTarget(node.expression, checker, seen);
  if (ts.isIdentifier(node)) {
    const decl = declaration(node, checker);
    if (
      decl &&
      ts.isVariableDeclaration(decl) &&
      decl.parent.flags & ts.NodeFlags.Const &&
      decl.initializer
    )
      return localTarget(decl.initializer, checker, seen);
  }
  return node;
}

function methodCalled(expr, checker) {
  const target = localTarget(expr, checker);
  if (ts.isIdentifier(target)) {
    const decl = declaration(target, checker);
    if (
      decl &&
      ts.isBindingElement(decl) &&
      ts.isVariableDeclaration(decl.parent.parent) &&
      decl.parent.parent.initializer
    ) {
      return {
        name: (decl.propertyName ?? decl.name).text,
        receiver: decl.parent.parent.initializer,
      };
    }
  }
  if (ts.isCallExpression(target) && member(target.expression)?.name === "bind")
    return methodCalled(member(target.expression).receiver, checker);
  return member(target);
}

function isDatabase(node, checker) {
  const type = checker.getNonNullableType(checker.getTypeAtLocation(node));
  const types = type.isUnionOrIntersection() ? type.types : [type];
  return types.some(
    (t) =>
      [t.symbol?.name, t.target?.symbol?.name, t.aliasSymbol?.name].some(
        (name) =>
          ["D1Database", "D1DatabaseSession", "DrizzleD1Database"].includes(
            name,
          ),
      ) ||
      t
        .getBaseTypes?.()
        ?.some((base) =>
          ["D1Database", "DrizzleD1Database"].includes(base.symbol?.name),
        ),
  );
}

function sqlLiteral(node, checker) {
  const value = localTarget(node, checker);
  if (!value) return;
  if (ts.isStringLiteralLike(value)) return value.text;
  if (
    ts.isTaggedTemplateExpression(value) &&
    ts.isNoSubstitutionTemplateLiteral(value.template)
  )
    return value.template.text;
  if (
    ts.isCallExpression(value) &&
    member(value.expression)?.name === "raw" &&
    value.arguments[0] &&
    ts.isStringLiteralLike(value.arguments[0])
  )
    return value.arguments[0].text;
}

function d1Call(node, checker, report, unknown, script) {
  if (!ts.isCallExpression(node)) return;
  const call = methodCalled(node.expression, checker);
  if (
    !call ||
    ![
      "batch",
      "transaction",
      "exec",
      "run",
      "prepare",
      "all",
      "get",
      "values",
    ].includes(call.name)
  )
    return;
  if (!isDatabase(call.receiver, checker)) {
    const untyped =
      checker.getTypeAtLocation(call.receiver).flags &
      (ts.TypeFlags.Any | ts.TypeFlags.Unknown);
    if (!untyped) return;
    // JavaScript recovery scripts get D1 bindings from the local runtime
    // without type information. Check these calls in both quality gates.
    if (!script) {
      if (call.name === "batch" || call.name === "transaction")
        unknown(`untyped receiver for ${call.name}`);
      return;
    }
    if (!["batch", "transaction", "prepare", "exec", "run"].includes(call.name))
      return;
  }
  if (call.name === "batch" || call.name === "transaction")
    return report(`d1: ${call.name}`);
  if (!node.arguments.length) return;
  const sql = sqlLiteral(node.arguments[0], checker);
  if (sql === undefined) return unknown("nonliteral SQL argument");
  const statements = sql.replace(
    /'(?:''|[^'])*'|"(?:""|[^"])*"|`[^`]*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?\*\//g,
    " ",
  );
  if (
    /(?:^|;)\s*(?:BEGIN(?:\s+(?:DEFERRED|IMMEDIATE|EXCLUSIVE|TRANSACTION))*|(?:END|COMMIT)(?:\s+TRANSACTION)?|ROLLBACK(?:\s+TRANSACTION)?(?:\s+TO\b[^;]*)?|(?:SAVEPOINT|RELEASE)\s+[^;]+)\s*(?:;|$)/i.test(
      statements,
    )
  )
    report("d1: SQL transaction control");
}

function scopeOf(node) {
  for (let p = node.parent; p; p = p.parent) {
    if ((ts.isFunctionLike(p) || ts.isVariableDeclaration(p)) && p.name)
      return p.name.getText();
  }
  return "module";
}

function devGuard(node) {
  function requiresDev(expr) {
    if (ts.isParenthesizedExpression(expr)) return requiresDev(expr.expression);
    if (expr.getText() === "import.meta.env.DEV") return true;
    return (
      ts.isBinaryExpression(expr) &&
      expr.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken &&
      (requiresDev(expr.left) || requiresDev(expr.right))
    );
  }
  for (let child = node; child.parent; child = child.parent) {
    if (
      ts.isIfStatement(child.parent) &&
      child === child.parent.thenStatement &&
      requiresDev(child.parent.expression)
    )
      return true;
  }
  return false;
}

// Identify raw console references including bound, computed and destructured usage.
// Fingerprints cover the enclosing use so changing arguments requires review.
function consoleSite(node, source, checker) {
  if (!ts.isIdentifier(node) || node.text !== "console") return;
  const symbol = checker.getSymbolAtLocation(node);
  if (
    symbol?.valueDeclaration &&
    !symbol.valueDeclaration.getSourceFile().isDeclarationFile
  )
    return;
  let use = node;
  if (
    (ts.isPropertyAccessExpression(node.parent) ||
      ts.isElementAccessExpression(node.parent)) &&
    node.parent.name !== node
  )
    use = node.parent;
  while (
    (ts.isPropertyAccessExpression(use.parent) ||
      ts.isElementAccessExpression(use.parent) ||
      ts.isCallExpression(use.parent)) &&
    use.parent.expression === use
  )
    use = use.parent;
  if (use === node && ts.isCallExpression(node.parent)) {
    // The outer console.method.bind(console) reference already represents the call.
    if (node.parent.expression.getText().startsWith("console.")) return;
    use = node.parent;
  }
  if (use === node && ts.isVariableDeclaration(node.parent)) use = node.parent;
  const print = ts
    .createPrinter({ removeComments: true })
    .printNode(ts.EmitHint.Unspecified, use, source);
  return (
    scopeOf(node) +
    " " +
    createHash("sha256").update(print).digest("hex").slice(0, 20)
  );
}

export function inspect(root, catalog, { onlyD1 = false } = {}) {
  const data = sourceGraph(root);
  const exceptions = [];
  const errors = [];
  const unknown = [...data.unknown];
  const runtime = data.graph.filter(
    (e) =>
      e.category === "local" &&
      e.kind !== "type" &&
      !e.from.startsWith("scripts/") &&
      !e.to.startsWith("scripts/"),
  );
  if (!onlyD1) {
    for (const site of new Set(cyclicEdges(runtime).map(edgeKey)))
      exceptions.push({ rule: "cycle", site });
    for (const authority of Object.values(catalog.authorities)) {
      if (!data.sources.has(authority.module))
        errors.push(`missing authority ${authority.module}`);
      for (const retired of authority.retired)
        if (data.sources.has(retired))
          errors.push(`retired authority ${retired}`);
    }
    const projections =
      catalog.authorities.patientWorkspaceAccess?.projections ?? {};
    for (const [file, names] of Object.entries(projections)) {
      const source = data.sources.get(file);
      for (const name of names) {
        const fn = source?.statements.find(
          (node) => ts.isFunctionDeclaration(node) && node.name?.text === name,
        );
        if (!fn?.body) {
          errors.push(`missing permission projection ${file}:${name}`);
          continue;
        }
        walk(fn.body, (node) => {
          const forbiddenHelper =
            ts.isCallExpression(node) &&
            [
              "hasCaregiverManagePermission",
              "canManageSupportPatient",
            ].includes(node.expression.getText());
          if (forbiddenHelper) {
            errors.push(`derived permission in ${file}:${name}`);
            return;
          }
          // A historical comparison used for a label is legitimate. Inspect
          // only the assignments which describe effective authorization.
          if (!ts.isPropertyAssignment(node) && !ts.isVariableDeclaration(node))
            return;
          if (
            !node.initializer ||
            ![
              "capabilities",
              "effectiveAccess",
              "hasManageAccess",
              "accessLevel",
            ].includes(node.name.getText())
          )
            return;
          walk(node.initializer, (expr) => {
            if (
              ts.isPropertyAccessExpression(expr) &&
              ["role", "grantedRole"].includes(expr.name.text)
            ) {
              errors.push(`derived permission in ${file}:${name}`);
            }
          });
        });
      }
    }
    for (const e of runtime) {
      if (
        /^app\/lib\/database\/.+-schema\.ts$/.test(e.from) &&
        e.to === "app/lib/database/schema.ts"
      )
        exceptions.push({ rule: "schema", site: edgeKey(e) });
    }
    for (const e of data.graph) {
      const allowed = catalog.pureModules[e.from];
      if (allowed && !allowed.includes(e.to))
        errors.push(`${e.from}: unapproved contract dependency ${e.to}`);
    }
  }
  for (const [file, source] of data.sources) {
    if (!production(file) && !file.startsWith("scripts/")) continue;
    walk(source, (node) => {
      const location = () =>
        file +
        ":" +
        (source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1);
      d1Call(
        node,
        data.checker,
        (msg) => errors.push(`${location()} ${msg}`),
        (reason) => unknown.push({ from: location(), reason }),
        file.startsWith("scripts/"),
      );
      if (onlyD1 || !production(file)) return;
      const site = consoleSite(node, source, data.checker);
      if (site)
        exceptions.push({
          rule: devGuard(node) ? "devConsole" : "console",
          site: `${file} ${site}`,
          location: location(),
        });
    });
  }
  if (!onlyD1) {
    const remaining = new Map();
    for (const group of catalog.exceptions) {
      if (!group.owner || !group.reason || !group.exit)
        throw new Error("Incomplete architecture exception");
      for (const site of group.sites) {
        const key = `${group.rule}:${site}`;
        remaining.set(key, (remaining.get(key) ?? 0) + 1);
      }
    }
    for (const { rule, site } of exceptions) {
      const key = `${rule}:${site}`;
      if ((remaining.get(key) ?? 0) < 1) errors.push(`new ${key}`);
      else remaining.set(key, remaining.get(key) - 1);
    }
    for (const [key, count] of remaining)
      if (count > 0) errors.push(`retire unused ${key}`);
  }
  return { data, errors, unknown, exceptions };
}

export function checkClientChunks(bundle, root, patterns) {
  root = fs.realpathSync(root);
  const denied = patterns.map((pattern) => new RegExp(pattern));
  const found = new Set();
  for (const chunk of Object.values(bundle)) {
    if (chunk.type !== "chunk") continue;
    for (const [id, info] of Object.entries(chunk.modules)) {
      if (!info.renderedLength) continue;
      const relative = path
        .relative(root, id.split("?")[0])
        .split(path.sep)
        .join("/");
      if (denied.some((pattern) => pattern.test(relative))) found.add(relative);
    }
  }
  if (found.size)
    throw new Error(
      `Server modules in browser chunks: ${[...found].sort().join(", ")}`,
    );
}

/** Install in the client Rollup environment after React Router prunes server exports. */
export function clientArchitectureGuard(root = process.cwd()) {
  return {
    name: "polaris-client-architecture",
    generateBundle(_options, bundle) {
      checkClientChunks(bundle, root, catalogAt(root).clientDenied);
    },
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const root = process.cwd();
  const result = inspect(root, catalogAt(root), {
    onlyD1: process.argv.includes("--d1"),
  });
  const dirty =
    execFileSync(
      "git",
      [
        "status",
        "--porcelain",
        "--",
        "app",
        "workers",
        "config",
        "scripts",
        "types",
        "tsconfig.json",
      ],
      { cwd: root, encoding: "utf8" },
    ).trim() !== "";
  const { digest, graph, sources, routes } = result.data;
  const counts = Object.fromEntries(
    ["local", "external", "unresolved", "generated/type", "resource"].map(
      (k) => [k, graph.filter((e) => e.category === k).length],
    ),
  );
  console.log(
    JSON.stringify({
      scope:
        "app/workers/config/types/scripts source; registered routes included",
      digest,
      dirty,
      files: sources.size,
      registeredRoutes: routes.size,
      imports: graph.length,
      uniqueLocalPairs: new Set(
        graph
          .filter((e) => e.category === "local")
          .map((e) => `${e.from} -> ${e.to}`),
      ).size,
      counts,
      unknown: result.unknown.length,
    }),
  );
  if (process.argv.includes("--details"))
    console.log(
      JSON.stringify(
        { unknown: result.unknown, exceptions: result.exceptions },
        null,
        2,
      ),
    );
  console.log(
    "Build evidence checks emitted client modules. Nonliteral imports, untyped receivers, constructed SQL and interprocedural flows need review.",
  );
  if (result.errors.length) {
    console.error(result.errors.join("\n"));
    process.exitCode = 1;
  }
}
