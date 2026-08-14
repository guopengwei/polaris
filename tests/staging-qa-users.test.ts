import { describe, expect, it } from "vitest";

import { buildQaFixtureSql } from "../scripts/staging/seed-qa-users.mjs";

describe("staging QA user seed", () => {
  it("creates isolated patient, caregiver, admin, and proxy fixtures", () => {
    const sql = buildQaFixtureSql({
      hashedPassword: "hashed-password",
      nowSeconds: 1_800_000_000,
    });

    expect(sql).toContain("qa.patient@staging.invalid");
    expect(sql).toContain("qa.caregiver@staging.invalid");
    expect(sql).toContain("qa.admin@staging.invalid");
    expect(sql).toContain("'caregiver_support'");
    expect(sql).toContain("'admin_ops_staging'");
    expect(sql).toContain("'qa_proxy_patient_staging'");
    expect(sql).toContain("proxy_owner_id");
    expect(sql).toContain("'hashed-password'");
    expect(sql).not.toContain("production");
    expect(sql).not.toMatch(/\b(?:BEGIN|COMMIT|SAVEPOINT)\b/u);
  });
});
