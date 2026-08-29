import { describe, expect, it, vi } from "vitest";
import { runManageReconfirmation } from "../scripts/caregiver/manage-reconfirmation.mjs";

const legacyRows = [
  {
    relationship_id: "relationship-1",
    patient_id: "patient-1",
    caregiver_id: "caregiver-1",
    patient_email: "patient@example.com",
    audit_created: 0,
    notification_created: 0,
  },
];

describe("Manage reconfirmation script", () => {
  it("is report-only by default and emits no writes", async () => {
    const query = vi.fn(async () => legacyRows);

    const report = await runManageReconfirmation({ db: { query } });

    expect(report.mode).toBe("report-only");
    expect(report.relationships).toEqual([
      expect.objectContaining({ relationshipId: "relationship-1" }),
    ]);
    expect(query).toHaveBeenCalledOnce();
  });

  it("uses stable idempotency keys for resume-safe reruns", async () => {
    const writes: string[] = [];
    const query = vi.fn(async (sql: string) => {
      if (sql.includes("SELECT pc.id")) return legacyRows;
      writes.push(sql);
      return [];
    });

    await runManageReconfirmation({ db: { query }, write: true });
    await runManageReconfirmation({ db: { query }, write: true });

    expect(writes).toHaveLength(2);
    for (const sql of writes) {
      expect(sql).toContain("INSERT OR IGNORE INTO support_audit_entries");
      expect(sql).toContain("INSERT OR IGNORE INTO email_notifications");
      expect(sql).toContain("manage-reconfirm:relationship-1");
    }
  });
});
