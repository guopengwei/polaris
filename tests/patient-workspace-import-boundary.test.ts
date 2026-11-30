// @vitest-environment node
import { readFileSync } from "node:fs";
import ts from "typescript";
import { expect, it } from "vitest";

it("keeps workspace URLs and tab segments out of their retired callers", () => {
  for (const path of [
    "app/hooks/use-assistant-scope.ts",
    "app/components/caregiver/workspace/workspace-sidebar.tsx",
  ]) {
    const file = ts.createSourceFile(
      path,
      readFileSync(path, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    function visit(node: ts.Node) {
      if (ts.isTemplateHead(node) || ts.isStringLiteral(node))
        expect(node.text).not.toMatch(
          /^\/dashboard\/(?:support\/patients|managed-patients|assistant)/u,
        );
      if (ts.isPropertyAssignment(node) && ts.isStringLiteral(node.initializer))
        expect(node.initializer.text).not.toBe("molecular-tumor-board");
      ts.forEachChild(node, visit);
    }
    visit(file);
  }
});
