import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

export function walk(node, visit) {
  visit(node);
  ts.forEachChild(node, (child) => walk(child, visit));
}

export function routeModules(root) {
  const routePath = path.join(root, "app/routes.ts");
  const routes = new Set(["app/root.tsx"]);
  if (fs.existsSync(routePath)) {
    const source = ts.createSourceFile(
      routePath,
      fs.readFileSync(routePath, "utf8"),
      ts.ScriptTarget.Latest,
    );
    walk(source, (node) => {
      if (ts.isStringLiteral(node) && /^routes\/.+\.[jt]sx?$/.test(node.text))
        routes.add(`app/${node.text}`);
    });
  }
  return routes;
}

function classifyImport(node, add) {
  if (
    ts.isImportDeclaration(node) ||
    (ts.isExportDeclaration(node) && node.moduleSpecifier)
  ) {
    const clause = node.importClause ?? node.exportClause;
    const bindings = clause?.namedBindings ?? clause;
    const elements = bindings?.elements ?? [];
    const typeOnly = clause?.isTypeOnly || node.isTypeOnly;
    if (typeOnly || elements.some((el) => el.isTypeOnly))
      add(node.moduleSpecifier, "type");
    if (
      !typeOnly &&
      (clause?.name ||
        !elements.length ||
        elements.some((el) => !el.isTypeOnly))
    )
      add(node.moduleSpecifier, "value");
  } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
    add(node.argument.literal, "type");
  } else if (
    ts.isCallExpression(node) &&
    (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === "require"))
  ) {
    add(node.arguments[0], "dynamic");
  }
}

export function sourceGraph(root) {
  const routes = routeModules(root);
  const config = ts.readConfigFile(
    path.join(root, "tsconfig.json"),
    ts.sys.readFile,
  );
  if (config.error)
    throw new Error(
      ts.flattenDiagnosticMessageText(config.error.messageText, "\n"),
    );
  const options = ts.convertCompilerOptionsFromJson(
    config.config.compilerOptions ?? {},
    root,
  ).options;
  const files = ["app", "workers", "config", "scripts", "types"]
    .flatMap((dir) =>
      ts.sys.readDirectory(
        path.join(root, dir),
        [".ts", ".tsx", ".js", ".mjs"],
        ["**/node_modules/**"],
      ),
    )
    .filter((file) => {
      const name = path.relative(root, file);
      return (
        !file.endsWith(".d.ts") &&
        (!/\.(test|spec)\.[jt]sx?$/.test(name) || routes.has(name))
      );
    })
    .sort();
  const generated = path.join(root, "worker-configuration.d.ts");
  const program = ts.createProgram(
    [...files, ...(fs.existsSync(generated) ? [generated] : [])],
    { ...options, allowJs: true, skipLibCheck: true },
  );
  const sources = new Map(
    files.map((file) => [
      path.relative(root, file),
      program.getSourceFile(file),
    ]),
  );
  const graph = [];
  const unknown = [];
  const digest = createHash("sha256").update(JSON.stringify(config.config));
  const cache = ts.createModuleResolutionCache(root, (x) => x, options);
  for (const [from, source] of sources) {
    digest.update(`${from}\0${source.text}\0`);
    walk(source, (node) =>
      classifyImport(node, (literal, kind) => {
        const line =
          source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
        if (!literal || !ts.isStringLiteralLike(literal)) {
          unknown.push({ from, line, reason: "nonliteral module specifier" });
          return;
        }
        const specifier = literal.text;
        const resolved = ts.resolveModuleName(
          specifier,
          source.fileName,
          options,
          ts.sys,
          cache,
        ).resolvedModule;
        const target =
          resolved && path.relative(root, resolved.resolvedFileName);
        const category = sources.has(target)
          ? "local"
          : /(?:^|\/)\+types(?:\/|$)/.test(specifier) ||
              (target?.endsWith(".d.ts") && !resolved.isExternalLibraryImport)
            ? "generated/type"
            : /\.(?:json|css|md|svg|png|woff2?)(?:\?|$)/.test(specifier)
              ? "resource"
              : /^(\.|~\/|@workers\/)/.test(specifier)
                ? "unresolved"
                : "external";
        if (category === "unresolved")
          unknown.push({ from, line, reason: `unresolved ${specifier}` });
        graph.push({
          from,
          to: category === "local" ? target : specifier,
          kind,
          category,
          line,
        });
      }),
    );
  }
  return {
    root,
    routes,
    sources,
    graph,
    unknown,
    checker: program.getTypeChecker(),
    digest: digest.digest("hex"),
  };
}

// Tarjan identifies cycle membership; the ratchet compares individual typed edges.
export function cyclicEdges(edges) {
  const adj = new Map();
  for (const { from, to } of edges) {
    if (!adj.has(from)) adj.set(from, new Set());
    adj.get(from).add(to);
  }
  const index = new Map();
  const low = new Map();
  const active = new Set();
  const stack = [];
  const component = new Map();
  let next = 0;
  function visit(file) {
    index.set(file, next);
    low.set(file, next++);
    active.add(file);
    stack.push(file);
    for (const other of adj.get(file) ?? []) {
      if (!index.has(other)) {
        visit(other);
        low.set(file, Math.min(low.get(file), low.get(other)));
      } else if (active.has(other))
        low.set(file, Math.min(low.get(file), index.get(other)));
    }
    if (index.get(file) !== low.get(file)) return;
    let member;
    do {
      member = stack.pop();
      active.delete(member);
      component.set(member, file);
    } while (member !== file);
  }
  for (const file of adj.keys()) if (!index.has(file)) visit(file);
  return edges.filter(
    ({ from, to }) => component.get(from) === component.get(to),
  );
}
