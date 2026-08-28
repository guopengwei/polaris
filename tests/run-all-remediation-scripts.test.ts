import { describe, expect, it, vi } from "vitest";
import {
  buildSecondOpinionCandidateSql,
  runEmptyGuidelineRemediation,
  runFailedMtbCompensation,
  runRunAllReadinessAudit,
  runSecondOpinionRecovery,
} from "../scripts/run-all/operations.mjs";

describe("run-all remediation operations", () => {
  it("reports charged empty recommendations without writing by default", async () => {
    const query = vi.fn(async (_sql: string) => [
      {
        payment_record_id: "payment-1",
        job_id: "job-1",
        credits_charged: 9,
        user_id: "billing-1",
        patient_id: "patient-1",
      },
    ]);

    const report = await runEmptyGuidelineRemediation({
      db: { query },
      write: false,
      limit: 100,
      now: new Date("2026-08-28T00:00:00.000Z"),
    });

    expect(report).toEqual({
      mode: "dry-run",
      candidateCount: 1,
      totalCredits: 9,
      candidateIds: ["payment-1"],
      appliedCount: 0,
    });
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]?.[0]).toMatch(/select[\s\S]+charged/iu);
  });

  it("uses the stable compensating transaction id and verifies the wallet", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([
        {
          payment_record_id: "payment-2",
          job_id: "job-2",
          credits_charged: 9,
          user_id: "billing-2",
          patient_id: "patient-2",
        },
      ])
      .mockResolvedValueOnce([
        {
          transaction_id: "remediation:empty-guideline:payment-2",
          user_id: "billing-2",
          amount: 9,
          wallet_balance: 29,
          balance_after: 29,
        },
      ]);

    const report = await runEmptyGuidelineRemediation({
      db: { query },
      write: true,
      adminUserId: "admin-1",
      limit: 100,
      now: new Date("2026-08-28T00:00:00.000Z"),
    });

    expect(report.appliedCount).toBe(1);
    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[1]?.[0]).toContain(
      "remediation:empty-guideline:payment-2",
    );
    expect(query.mock.calls[1]?.[0]).toContain("support_audit_entries");
    expect(query.mock.calls[1]?.[0]).not.toMatch(
      /from credit_transactions as transaction\b/iu,
    );
  });

  it("compensates charged failed MTB reports with an append-only stable id", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([
        {
          payment_record_id: "mtb-payment-1",
          job_id: "mtb-1",
          credits_charged: 18,
          user_id: "billing-1",
          patient_id: "patient-1",
        },
      ])
      .mockResolvedValueOnce([
        {
          transaction_id: "remediation:failed-mtb:mtb-payment-1",
          user_id: "billing-1",
          amount: 18,
          wallet_balance: 38,
          balance_after: 38,
        },
      ]);
    const report = await runFailedMtbCompensation({
      db: { query },
      write: true,
      adminUserId: "admin-1",
      limit: 100,
      now: new Date("2026-08-28T00:00:00.000Z"),
    });
    expect(report).toMatchObject({ appliedCount: 1, totalCredits: 18 });
    expect(query.mock.calls[1]?.[0]).toContain(
      "remediation:failed-mtb:mtb-payment-1",
    );
    expect(query.mock.calls[1]?.[0]).toContain("compensated_failed_mtb_charge");
    expect(query.mock.calls[1]?.[0]).not.toMatch(
      /update job_payment_records/iu,
    );
    expect(query.mock.calls[1]?.[0]).toContain(
      "from credit_transactions as credit_txn",
    );
  });

  it("selects second-opinion recovery only from the current snapshot", () => {
    const sql = buildSecondOpinionCandidateSql({
      limit: 100,
      patientId: undefined,
    });
    expect(sql).toContain("latest_snapshot.input_hash = failed.context_hash");
    expect(sql).toContain("payment.payment_status = 'refunded'");
    expect(sql).toContain("analysis.status = 'completed'");
    expect(sql).toMatch(/second_opinion_output_invalid/iu);
    expect(sql).toContain("not exists");
  });

  it("does not create replacements in second-opinion report mode", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([secondOpinionCandidate()]);
    const schedule = vi.fn();

    const report = await runSecondOpinionRecovery({
      db: { query },
      scheduler: { schedule },
      write: false,
      limit: 100,
      now: new Date("2026-08-28T00:00:00.000Z"),
    });

    expect(report).toMatchObject({
      mode: "dry-run",
      candidateCount: 1,
      scheduledCount: 0,
      resolvedCount: 0,
    });
    expect(query).toHaveBeenCalledTimes(2);
    expect(schedule).not.toHaveBeenCalled();
  });

  it("creates one deterministic replacement and resolves only after success", async () => {
    const firstQuery = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([secondOpinionCandidate()])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    const schedule = vi.fn(async (_input: unknown) => ({
      jobId: "remediation:second-opinion:dead-letter-1",
      queued: true,
    }));

    const first = await runSecondOpinionRecovery({
      db: { query: firstQuery },
      scheduler: { schedule },
      write: true,
      adminUserId: "admin-1",
      limit: 100,
      now: new Date("2026-08-28T00:00:00.000Z"),
    });
    expect(first).toMatchObject({ scheduledCount: 1, resolvedCount: 0 });
    expect(schedule).toHaveBeenCalledTimes(1);
    expect(schedule.mock.calls[0]?.[0]).toMatchObject({
      jobId: "remediation:second-opinion:dead-letter-1",
      force: true,
      recoveryDeadLetterId: "dead-letter-1",
      recoveryOriginalJobId: "failed-job-1",
    });
    expect(
      (firstQuery.mock.calls as unknown as Array<[string]>).some(([sql]) =>
        String(sql).includes("status = 'resolved'"),
      ),
    ).toBe(false);

    const secondQuery = vi
      .fn()
      .mockResolvedValueOnce([
        {
          dead_letter_id: "dead-letter-1",
          replacement_job_id: "remediation:second-opinion:dead-letter-1",
        },
      ])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    const second = await runSecondOpinionRecovery({
      db: { query: secondQuery },
      scheduler: { schedule },
      write: true,
      adminUserId: "admin-1",
      limit: 100,
      now: new Date("2026-08-28T00:05:00.000Z"),
    });
    expect(second).toMatchObject({ scheduledCount: 0, resolvedCount: 1 });
    expect(schedule).toHaveBeenCalledTimes(1);
    expect(
      (secondQuery.mock.calls as unknown as Array<[string]>)[2]?.[0],
    ).toContain("status = 'resolved'");
  });

  it("runs the production-readiness audit with read-only queries", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce([
        { snapshot_count: 20, missing_count: 1, ambiguous_count: 2 },
      ])
      .mockResolvedValueOnce([
        { completed_count: 10, empty_count: 2, empty_frequency: 0.2 },
      ])
      .mockResolvedValueOnce([
        { active_count: 5, stuck_count: 1, stuck_rate: 0.2 },
      ])
      .mockResolvedValueOnce([
        {
          orchestration_version: 1,
          terminal_count: 40,
          unexpected_failure_count: 2,
          unexpected_failure_rate: 0.05,
        },
      ])
      .mockResolvedValueOnce([
        { unsettled_count: 0, duplicate_charge_count: 0 },
      ]);

    const report = await runRunAllReadinessAudit({
      db: { query },
      now: new Date("2026-08-28T00:00:00.000Z"),
    });

    expect(report).toMatchObject({
      conditions: { missing_count: 1, ambiguous_count: 2 },
      guidelineRecommendations: { empty_count: 2 },
      activeRuns: { stuck_count: 1 },
      paymentInvariants: {
        unsettled_count: 0,
        duplicate_charge_count: 0,
      },
    });
    expect(query).toHaveBeenCalledTimes(5);
    for (const [sql] of query.mock.calls) {
      expect(String(sql).trim()).toMatch(/^(select|with)\b/iu);
      expect(String(sql)).not.toMatch(/\b(insert|update|delete)\b/iu);
    }
  });
});

function secondOpinionCandidate() {
  return {
    dead_letter_id: "dead-letter-1",
    original_job_id: "failed-job-1",
    patient_id: "patient-1",
    guideline_id: "Non-Small Cell Lung Cancer",
    context_hash: "snapshot-hash-1",
    question_hash: "question-hash-1",
    language: "en",
    job_payload: JSON.stringify({
      analysisRunId: "analysis-run-1",
      questions: ["What should the care team review?"],
    }),
    payment_user_id: "billing-1",
    replacement_job_id: null,
    replacement_status: null,
  };
}
