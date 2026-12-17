import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

it("accepts only the frozen bytes of existing tracked operational artifacts", () => {
  const cwd = mkdtempSync(join(tmpdir(), "polaris-hygiene-"));
  const run = () =>
    spawnSync(
      process.execPath,
      ["scripts/security/check-repository-hygiene.mjs"],
      {
        cwd,
        encoding: "utf8",
      },
    );
  try {
    execFileSync("git", ["init", "-q"], { cwd });
    for (const dir of ["scripts/security", "config/security", ".scratch"])
      mkdirSync(join(cwd, dir), { recursive: true });
    copyFileSync(
      join(process.cwd(), "scripts/security/check-repository-hygiene.mjs"),
      join(cwd, "scripts/security/check-repository-hygiene.mjs"),
    );
    const target = ".scratch/synthetic-build.log";
    const content = "Synthetic build output.\n";
    writeFileSync(join(cwd, target), content);
    writeFileSync(
      join(cwd, "config/security/legacy-operational-artifacts.sha256"),
      `${createHash("sha256")
        .update(target)
        .update("\x00")
        .update(content)
        .digest("hex")}\n`,
    );
    execFileSync("git", ["add", target], { cwd });
    expect(run().status).toBe(0);

    writeFileSync(join(cwd, target), "Different synthetic output.\n");
    expect(run().stderr).toContain("generated operational artifact");

    writeFileSync(join(cwd, target), content);
    writeFileSync(
      join(cwd, ".scratch/new-capture.png"),
      Buffer.from([1, 2, 3]),
    );
    execFileSync("git", ["add", ".scratch/new-capture.png"], { cwd });
    const result = run();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(".scratch/new-capture.png");
    expect(result.stderr).not.toContain("Synthetic");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
