import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createNewLlmJob } from "@workers/shared/llm-jobs/runtime";
import ts from "typescript";
import { expect, it } from "vitest";
import { llmJobs, user } from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

it("checks new job phases before insertion and uses family defaults", async () => {
  const context = await createTestContext({ seed: false });
  try {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      name: "Fixture",
      email: "fixture@example.test",
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    const job = {
      id: randomUUID(),
      patientId,
      payload: {
        analysisLineage: { patientId, contextHash: "fixture", sources: [] },
      },
      worker: "trial-matcher" as const,
      jobType: "trial-matching",
    };
    await expect(async () =>
      createNewLlmJob(context.db, { ...job, phase: "obsolete" }),
    ).rejects.toThrow(/Unknown LLM job phase/);
    await expect(async () =>
      createNewLlmJob(context.db, { ...job, jobType: "constructor" }),
    ).rejects.toThrow(/Unknown LLM job type/);
    expect(await context.db.select().from(llmJobs)).toHaveLength(0);
    expect(await createNewLlmJob(context.db, job)).toMatchObject({
      phase: "search",
      maxAttempts: 3,
    });
  } finally {
    context.dispose();
  }
});

function importsUnvalidatedCreation(path: string, source: string) {
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  return tree.statements.some((node) => {
    if (
      !ts.isImportDeclaration(node) ||
      !ts.isStringLiteral(node.moduleSpecifier) ||
      !node.moduleSpecifier.text.endsWith("llm-jobs/runtime")
    )
      return false;
    const bindings = node.importClause?.namedBindings;
    return (
      bindings &&
      ts.isNamedImports(bindings) &&
      bindings.elements.some(
        (entry) => (entry.propertyName ?? entry.name).text === "createLlmJob",
      )
    );
  });
}
it("requires production callers to use validated creation or the owner repair API", () => {
  expect(
    importsUnvalidatedCreation(
      "example.ts",
      'import {createLlmJob as create} from "@workers/shared/llm-jobs/runtime";',
    ),
  ).toBe(true);
  const paths = execFileSync("git", ["ls-files", "-z", "app", "workers"], {
    encoding: "utf8",
  }).split("\0");
  const callers = paths.filter((path) => {
    if (!/\.tsx?$/.test(path)) return false;
    const source = readFileSync(path, "utf8");
    return (
      source.includes("createLlmJob") &&
      importsUnvalidatedCreation(path, source)
    );
  });
  expect(callers).toEqual([]);
});
