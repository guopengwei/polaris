import { auditProfessionalArtifactOrphans } from "@workers/cleanup/professional-artifact-audit";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { llmJobs, user } from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
beforeEach(async () => {
  context = await createTestContext({ seed: false });
});
afterEach(() => context.dispose());
it("inventories only old unowned professional sources and returns the bounded continuation", async () => {
  const now = new Date();
  await context.db.insert(user).values({
    id: "audit-patient",
    name: "Synthetic",
    email: "audit@example.test",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(llmJobs).values({
    id: "live-job",
    worker: "pro-reports",
    jobType: "his_export",
    patientId: "audit-patient",
    resultRef: "pro-reports/his-export/custom.json",
    status: "completed",
    queuedAt: now,
    availableAt: now,
    createdAt: now,
    updatedAt: now,
  });
  const old = new Date(now.getTime() - 8 * 86400_000);
  const list = vi.fn().mockResolvedValue({
    objects: [
      { key: "pro-reports/his-export/live-job.json", uploaded: old },
      { key: "pro-reports/his-export/custom.json", uploaded: old },
      { key: "pro-reports/patient-education/orphan.md", uploaded: old },
      { key: "pro-reports/his-export/orphan.json", uploaded: old },
      { key: "pro-reports/patient-education/in-flight.md", uploaded: now },
      { key: "pro-reports/unknown/retain.json", uploaded: old },
    ],
    truncated: true,
    cursor: "page-2",
  });
  const result = await auditProfessionalArtifactOrphans({
    db: context.env.DB,
    r2: { list },
    cursor: "page-1",
    now,
  });
  expect(result).toEqual({
    scanned: 6,
    orphanKeys: [
      "pro-reports/patient-education/orphan.md",
      "pro-reports/his-export/orphan.json",
    ],
    nextCursor: "page-2",
  });
  expect(list).toHaveBeenCalledWith({
    prefix: "pro-reports/",
    limit: 100,
    cursor: "page-1",
  });
});
