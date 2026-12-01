import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

// Read-only snapshot inventory. It does not claim to prove runtime reachability.
const root = path.resolve(process.argv[2] ?? '.');
const out = path.resolve(process.argv[3] ?? './architecture-evidence');
const dependencyRoot = path.resolve(process.argv[4] ?? root);
const require = createRequire(path.join(dependencyRoot, 'package.json'));
const ts = require('typescript');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
const tracked = git('ls-files', '-z').split('\0').filter(Boolean);
// Route modules can legitimately end in .test.ts (notification test-email API).
// Resolve the framework registration before classifying test-name suffixes.
const registeredRouteModules = new Set();
const routeConfig = ts.createSourceFile('app/routes.ts', fs.readFileSync(path.join(root, 'app/routes.ts'), 'utf8'), ts.ScriptTarget.Latest, true);
function visitRoute(n) {
  if (ts.isStringLiteral(n) && /^routes\/.+\.(ts|tsx)$/.test(n.text)) registeredRouteModules.add(`app/${n.text}`);
  ts.forEachChild(n, visitRoute);
}
visitRoute(routeConfig);
const isTest = p => /\.(test|spec)\.tsx?$/.test(p) && !registeredRouteModules.has(p);
const production = tracked.filter(p => /^(app|workers)\/.+\.(ts|tsx)$/.test(p) && !isTest(p));
const files = [...production, ...tracked.filter(p => /^(config|types)\/.+\.(ts|tsx)$/.test(p))];
const fileSet = new Set(files);
const cfg = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile);
const options = ts.parseJsonConfigFileContent(cfg.config, ts.sys, root).options;
const edges = [], external = [], unresolved = [], records = [], schemas = [];
const group = p => {
  if (p.startsWith('workers/')) return p.split('/').slice(0, 2).join('/');
  if (p.startsWith('app/lib/')) return p.split('/').slice(0, 3).join('/');
  return p.split('/').slice(0, 2).join('/');
};
for (const file of files) {
  const absolute = path.join(root, file);
  const source = fs.readFileSync(absolute, 'utf8');
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const line = n => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const exported = [];
  const recordEdge = (specifier, kind, node) => {
    const resolution = ts.resolveModuleName(specifier, absolute, options, ts.sys).resolvedModule;
    const target = resolution ? path.relative(root, resolution.resolvedFileName).split(path.sep).join('/') : undefined;
    const row = { from: file, specifier, kind, line: line(node) };
    if (target && fileSet.has(target)) edges.push({ ...row, to: target });
    else if (specifier.startsWith('.') || specifier.startsWith('~/') || specifier.startsWith('@workers/')) {
      unresolved.push({ ...row, resolved: target ?? null });
    } else external.push({ ...row, package: specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0] });
  };
  const visit = n => {
    if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
      const clause = n.importClause;
      const named = clause?.namedBindings;
      const typeOnly = clause?.isTypeOnly || (!clause?.name && named && ts.isNamedImports(named) && named.elements.length > 0 && named.elements.every(e => e.isTypeOnly));
      recordEdge(n.moduleSpecifier.text, typeOnly ? 'type' : 'static', n);
    } else if (ts.isExportDeclaration(n) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
      const typeOnly = n.isTypeOnly || (n.exportClause && ts.isNamedExports(n.exportClause) && n.exportClause.elements.length > 0 && n.exportClause.elements.every(e => e.isTypeOnly));
      recordEdge(n.moduleSpecifier.text, typeOnly ? 'type' : 'static', n);
    } else if (ts.isCallExpression(n) && n.arguments.length && ts.isStringLiteral(n.arguments[0])) {
      if (n.expression.kind === ts.SyntaxKind.ImportKeyword) recordEdge(n.arguments[0].text, 'dynamic', n);
      if (ts.isIdentifier(n.expression) && n.expression.text === 'require') recordEdge(n.arguments[0].text, 'require', n);
      if (ts.isIdentifier(n.expression) && n.expression.text === 'sqliteTable') {
        const declaration = n.parent;
        schemas.push({ file, line: line(n), table: n.arguments[0].text, symbol: ts.isVariableDeclaration(declaration) ? declaration.name.getText(sf) : null });
      }
    } else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && ts.isStringLiteral(n.argument.literal)) recordEdge(n.argument.literal.text, 'type', n);
    if (ts.canHaveModifiers(n) && ts.getModifiers(n)?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
      if (n.name) exported.push({ name: n.name.getText(sf), line: line(n) });
      if (ts.isVariableStatement(n)) for (const d of n.declarationList.declarations) exported.push({ name: d.name.getText(sf), line: line(d) });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  records.push({ path: file, group: group(file), lines: source.split(/\r?\n/).length - (source.endsWith('\n') ? 1 : 0), bytes: Buffer.byteLength(source), sha256: createHash('sha256').update(source).digest('hex'), exports: exported });
}
function scc(selected) {
  const adj = new Map(files.map(f => [f, []]));
  for (const e of selected) adj.get(e.from).push(e.to);
  let next = 0;
  const index = new Map(), low = new Map(), stack = [], active = new Set(), result = [];
  function walk(v) {
    index.set(v, next); low.set(v, next++); stack.push(v); active.add(v);
    for (const w of adj.get(v)) {
      if (!index.has(w)) { walk(w); low.set(v, Math.min(low.get(v), low.get(w))); }
      else if (active.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
    }
    if (index.get(v) === low.get(v)) {
      const component = []; let w;
      do { w = stack.pop(); active.delete(w); component.push(w); } while (w !== v);
      if (component.length > 1 || adj.get(v).includes(v)) result.push(component.sort());
    }
  }
  for (const f of files) if (!index.has(f)) walk(f);
  return result.sort((a, b) => b.length - a.length || a[0].localeCompare(b[0]));
}
const staticEdges = edges.filter(e => ['static', 'require'].includes(e.kind));
const runtimeEdges = edges.filter(e => e.kind !== 'type');
const dependencies = {};
for (const e of edges) {
  const key = `${group(e.from)} -> ${group(e.to)} [${e.kind}]`;
  dependencies[key] = (dependencies[key] ?? 0) + 1;
}
const indegree = new Map(), outdegree = new Map();
for (const e of runtimeEdges) {
  if (!indegree.has(e.to)) indegree.set(e.to, new Set()); indegree.get(e.to).add(e.from);
  if (!outdegree.has(e.from)) outdegree.set(e.from, new Set()); outdegree.get(e.from).add(e.to);
}
const top = m => [...m.entries()].map(([file, set]) => ({ file, count: set.size })).sort((a,b) => b.count-a.count).slice(0,30);
const externalUsage = {};
for (const e of external) {
  externalUsage[e.package] ??= { static: new Set(), dynamic: new Set(), type: new Set(), require: new Set() };
  externalUsage[e.package][e.kind].add(e.from);
}
for (const [name, kinds] of Object.entries(externalUsage)) externalUsage[name] = Object.fromEntries(Object.entries(kinds).map(([kind,set]) => [kind,[...set].sort()]));
const allCounts = {};
for (const p of tracked) { const prefix=p.split('/')[0]; allCounts[prefix]=(allCounts[prefix]??0)+1; }
const cycles = { static_value: scc(staticEdges), runtime_including_literal_dynamic: scc(runtimeEdges), including_types: scc(edges) };
const summary = {
  commit: git('rev-parse','HEAD').trim(),
  git_tree: git('rev-parse','HEAD^{tree}').trim(),
  scoped_tracked_changes: git('diff','--name-only','HEAD','--','app','workers','config','types').trim().split('\n').filter(Boolean),
  source_digest_sha256: createHash('sha256').update(records.map(r=>`${r.path}\0${r.sha256}\n`).join('')).digest('hex'),
  method: 'TypeScript AST import/export/require and literal dynamic imports; production app/workers plus config/types TS. Value imports are syntactic: unused imports may be tree-shaken. Type-only edges are separate. Nonliteral runtime resolution, framework route discovery and remote call graphs are not inferred.',
  tracked_files: tracked.length, root_counts: allCounts,
  production_ts_files: production.length,
  production_ts_lines: records.filter(r=>production.includes(r.path)).reduce((n,r)=>n+r.lines,0),
  locale_ts_lines: records.filter(r=>r.path.startsWith('app/lib/i18n/locales/')).reduce((n,r)=>n+r.lines,0),
  test_files: tracked.filter(isTest).length,
  registered_routes_with_test_suffix: [...registeredRouteModules].filter(p=>/\.(test|spec)\.tsx?$/.test(p)),
  route_modules: production.filter(p=>p.startsWith('app/routes/')).length,
  migrations: tracked.filter(p=>p.startsWith('drizzle/')&&p.endsWith('.sql')).length,
  wrangler_configs: tracked.filter(p=>/^wrangler.*\.jsonc$/.test(p)).length,
  schema_tables: schemas.length,
  graph: { files: files.length, edges: edges.length, by_kind: Object.fromEntries(['static','dynamic','type','require'].map(k=>[k,edges.filter(e=>e.kind===k).length])), static_sccs:cycles.static_value.length, runtime_sccs:cycles.runtime_including_literal_dynamic.length, all_sccs:cycles.including_types.length },
  cross_layer: {
    app_to_workers: runtimeEdges.filter(e=>e.from.startsWith('app/')&&e.to.startsWith('workers/')).length,
    workers_to_app: runtimeEdges.filter(e=>e.from.startsWith('workers/')&&e.to.startsWith('app/')).length,
    route_to_database: runtimeEdges.filter(e=>e.from.startsWith('app/routes/')&&e.to.startsWith('app/lib/database/')).length,
    worker_entrypoint_imports: runtimeEdges.filter(e=>/^workers\/[^/]+\/index\.ts$/.test(e.to))
  }, top_fan_in:top(indegree), top_fan_out:top(outdegree),
  largest_non_locale: records.filter(r=>!r.path.startsWith('app/lib/i18n/')).sort((a,b)=>b.lines-a.lines).slice(0,25).map(({exports,...r})=>r)
};
fs.mkdirSync(out,{recursive:true});
for (const [name,data] of Object.entries({summary,files:records,edges,cycles,external_usage:externalUsage,unresolved,schemas,group_dependencies:dependencies})) fs.writeFileSync(path.join(out,`${name}.json`),JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify({commit:summary.commit, production_ts_files:summary.production_ts_files, production_ts_lines:summary.production_ts_lines, locale_ts_lines:summary.locale_ts_lines, schema_tables:summary.schema_tables, graph:summary.graph, cross_layer:summary.cross_layer, static_sccs:cycles.static_value, runtime_sccs:cycles.runtime_including_literal_dynamic},null,2));
