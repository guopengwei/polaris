import { readFileSync } from "node:fs";
import ts from "typescript";
import { expect, it } from "vitest";

function source(path: string) {
  return ts.createSourceFile(
    path,
    readFileSync(path, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
}
const routePaths = [
  "app/routes/dashboard/research-contribution.tsx",
  "app/routes/dashboard/support.patients.$patientId/research-contribution.tsx",
];
it("keeps the mobile record module's public surface scoped to its two consumers' primitives", () => {
  const file = source("app/components/ui/data-table.tsx");
  const names = file.statements.flatMap((node) => {
    if (ts.isExportDeclaration(node))
      return node.exportClause && ts.isNamedExports(node.exportClause)
        ? node.exportClause.elements.map((item) => item.name.text)
        : ["*"];
    if (
      ts.canHaveModifiers(node) &&
      ts
        .getModifiers(node)
        ?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      if (ts.isFunctionDeclaration(node)) return [node.name?.text];
      return [node.getText()];
    }
    return [];
  });
  expect(names.sort()).toEqual(["MobileRecord", "MobileRecordField"]);
});
it.each(routePaths)("uses shared desktop tables in %s", (path) => {
  const imports = source(path).statements.filter(ts.isImportDeclaration);
  expect(
    imports.some((node) =>
      node.moduleSpecifier.getText().includes("~/components/ui/table"),
    ),
  ).toBe(true);
  for (const node of imports.filter((node) =>
    node.moduleSpecifier.getText().includes("~/components/ui/data-table"),
  )) {
    const bindings = node.importClause?.namedBindings;
    expect(
      bindings && ts.isNamedImports(bindings)
        ? bindings.elements.map((item) => (item.propertyName ?? item.name).text)
        : [],
    ).toEqual(["MobileRecord", "MobileRecordField"]);
  }
});
