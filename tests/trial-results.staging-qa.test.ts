import { describe, expect, it } from "vitest";
import {
  resolveStagingTrialResultsQaView,
  TRIAL_RESULTS_QA_CAREGIVER_ID,
  TRIAL_RESULTS_QA_PATIENT_ID,
  TRIAL_RESULTS_QA_PROXY_PATIENT_ID,
} from "~/lib/trial-results/staging-qa.server";

describe("staging trial-results QA scenarios", () => {
  it("fails closed outside staging and for non-QA identities", () => {
    const request = new Request(
      "https://example.test/dashboard/trials?trialResultsQaScenario=completed",
    );

    expect(
      resolveStagingTrialResultsQaView({
        request,
        environment: "production",
        actorId: TRIAL_RESULTS_QA_PATIENT_ID,
        patientId: TRIAL_RESULTS_QA_PATIENT_ID,
        audience: "patient",
      }),
    ).toBeNull();
    expect(
      resolveStagingTrialResultsQaView({
        request,
        environment: "staging",
        actorId: "real-user",
        patientId: TRIAL_RESULTS_QA_PATIENT_ID,
        audience: "patient",
      }),
    ).toBeNull();
    expect(
      resolveStagingTrialResultsQaView({
        request,
        environment: "staging",
        actorId: TRIAL_RESULTS_QA_CAREGIVER_ID,
        patientId: "real-patient",
        audience: "support",
      }),
    ).toBeNull();
  });

  it.each([
    ["empty", "complete", null, false, 0, "current"],
    ["completed", "complete", null, false, 2, "current"],
    ["rerunning", "running", null, true, 2, "reassessing"],
    ["retrying", "retrying", 2, true, 2, "reassessing"],
    ["failed", "needs-attention", null, false, 2, "failed"],
    ["stale-snapshot", "running", null, true, 2, "stale"],
    ["score-unavailable", "complete", null, false, 2, "current"],
    ["legacy", "complete", null, false, 2, "legacy"],
  ] as const)(
    "builds the %s browser state",
    (scenario, state, attempt, priorSnapshot, count, lifecycle) => {
      const view = resolveStagingTrialResultsQaView({
        request: new Request(
          `https://example.test/dashboard/trials?trialResultsQaScenario=${scenario}`,
        ),
        environment: "staging",
        actorId: TRIAL_RESULTS_QA_PATIENT_ID,
        patientId: TRIAL_RESULTS_QA_PATIENT_ID,
        audience: "patient",
      });

      expect(view).not.toBeNull();
      expect(view?.executionState).toBe(state);
      expect(view?.attempt).toBe(attempt);
      expect(view?.priorSnapshot).toBe(priorSnapshot);
      expect(view?.presentation.candidatePage.items).toHaveLength(count);
      expect(view?.presentation.lifecycle).toBe(lifecycle);
      expect(view?.presentation.patientId).toBe(TRIAL_RESULTS_QA_PATIENT_ID);
    },
  );

  it("uses the same clinical candidates in patient, managed, and support contexts", () => {
    const request = new Request(
      "https://example.test/trials?trialResultsQaScenario=completed",
    );
    const patient = resolveStagingTrialResultsQaView({
      request,
      environment: "staging",
      actorId: TRIAL_RESULTS_QA_PATIENT_ID,
      patientId: TRIAL_RESULTS_QA_PATIENT_ID,
      audience: "patient",
    });
    const managed = resolveStagingTrialResultsQaView({
      request,
      environment: "staging",
      actorId: TRIAL_RESULTS_QA_CAREGIVER_ID,
      patientId: TRIAL_RESULTS_QA_PROXY_PATIENT_ID,
      audience: "managed-patient",
    });
    const support = resolveStagingTrialResultsQaView({
      request,
      environment: "staging",
      actorId: TRIAL_RESULTS_QA_CAREGIVER_ID,
      patientId: TRIAL_RESULTS_QA_PATIENT_ID,
      audience: "support",
    });

    const clinicalContent = (view: NonNullable<typeof patient>) =>
      view.presentation.candidatePage.items.map((candidate) => ({
        title: candidate.title,
        nctId: candidate.nctId,
        score: candidate.relevanceScore,
        findings: candidate.criterionFindings,
      }));

    if (!patient || !managed || !support) {
      throw new Error("Expected all QA audience views");
    }
    expect(clinicalContent(patient)).toEqual(clinicalContent(managed));
    expect(clinicalContent(patient)).toEqual(clinicalContent(support));
    expect(patient?.presentation.audience).toBe("patient");
    expect(managed?.presentation.audience).toBe("managed-patient");
    expect(support?.presentation.audience).toBe("support");
  });

  it("renders score-unavailable, stale, and legacy semantics without eligibility claims", () => {
    const load = (scenario: string) =>
      resolveStagingTrialResultsQaView({
        request: new Request(
          `https://example.test/trials?trialResultsQaScenario=${scenario}`,
        ),
        environment: "staging",
        actorId: TRIAL_RESULTS_QA_CAREGIVER_ID,
        patientId: TRIAL_RESULTS_QA_PATIENT_ID,
        audience: "support",
      });

    expect(
      load("score-unavailable")?.presentation.candidatePage.items.every(
        (candidate) => candidate.relevanceScore === null,
      ),
    ).toBe(true);
    expect(
      load("stale-snapshot")?.presentation.candidatePage.items.every(
        (candidate) => candidate.freshness === "stale",
      ),
    ).toBe(true);
    expect(load("legacy")?.presentation.safetyNotice).toContain(
      "Legacy Assessment",
    );
    expect(load("completed")?.presentation.safetyNotice).toContain(
      "does not confirm eligibility",
    );
  });

  it("keeps synthetic actions local and disables non-persisted server exports", () => {
    const view = resolveStagingTrialResultsQaView({
      request: new Request(
        "https://example.test/trials?trialResultsQaScenario=completed",
      ),
      environment: "staging",
      actorId: TRIAL_RESULTS_QA_PATIENT_ID,
      patientId: TRIAL_RESULTS_QA_PATIENT_ID,
      audience: "patient",
    });

    expect(view?.presentation.actions).toContain(
      "create-client-discussion-packet",
    );
    expect(view?.presentation.actions).not.toContain(
      "create-discussion-packet",
    );
  });
});
