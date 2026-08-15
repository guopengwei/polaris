import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(join(process.cwd(), path), "utf8");
}

describe("dashboard UI safety contracts", () => {
  it("keeps mobile dashboard identity and desktop consent actions visible", () => {
    const admin = source("app/routes/admin/dashboard.tsx");
    const caregiver = source("app/routes/dashboard/support.tsx");

    expect(admin).toContain('mobilePresentation="content"');
    expect(caregiver).toContain('mobilePresentation="content"');
    expect(admin).toContain('className="w-full table-fixed"');
    expect(admin).not.toContain('className="min-w-[860px]"');
  });

  it("uses the shared alert dialog for managed-patient deletion", () => {
    const caregiver = source("app/routes/dashboard/support.tsx");

    expect(caregiver).toContain("<AlertDialogTrigger asChild>");
    expect(caregiver).not.toContain("window.confirm");
  });

  it("allows patient overview cards to use their natural content height", () => {
    const patient = source("app/routes/dashboard/index.tsx");

    expect(patient).not.toContain('<Card className="h-full">');
  });
});
