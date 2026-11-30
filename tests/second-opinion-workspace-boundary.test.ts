import { readFileSync } from "node:fs";
import ts from "typescript";
import { expect, it } from "vitest";

const patientRoute = "app/routes/dashboard/second-opinion.tsx";
const proxyRoute =
  "app/routes/dashboard/managed-patients.$proxyPatientId/second-opinion.tsx";
const feature = [
  "app/lib/second-opinion/workspace.ts",
  "app/components/second-opinion/second-opinion-workspace.tsx",
  "app/components/second-opinion/second-opinion-report.tsx",
];
function readImports(path: string) {
  const source = ts.createSourceFile(
    path,
    readFileSync(path, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  return source.statements
    .filter(ts.isImportDeclaration)
    .filter((node) => !node.importClause?.isTypeOnly);
}
it.each(feature)(
  "keeps %s independent of route modules and loader hooks",
  (path) => {
    for (const node of readImports(path)) {
      expect(node.moduleSpecifier.getText()).not.toMatch(
        /(?:~\/|\.\.\/|^)routes\//,
      );
      expect(node.importClause?.getText()).not.toMatch(
        /\buse(?:Route)?LoaderData\b/,
      );
    }
  },
);
it.each([patientRoute, proxyRoute])(
  "adapts its own loader into the feature in %s",
  (path) => {
    const imports = readImports(path).map((node) =>
      node.moduleSpecifier.getText(),
    );
    expect(imports.some((source) => source.includes("/routes/"))).toBe(false);
    expect(
      imports.some((source) =>
        source.includes("/second-opinion/second-opinion-workspace"),
      ),
    ).toBe(true);
  },
);
