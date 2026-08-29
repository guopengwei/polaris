import { describe, expect, it } from "vitest";
import {
  managedPatientRoutes,
  patientRoutes,
  supportPatientRoutes,
  supportRoutes,
} from "~/lib/routes";

describe("route helpers", () => {
  it("builds patient self workspace paths", () => {
    expect(patientRoutes.home()).toBe("/dashboard");
    expect(patientRoutes.tasks()).toBe("/dashboard/tasks");
    expect(patientRoutes.reports()).toBe("/dashboard/reports");
    expect(patientRoutes.researchContribution()).toBe(
      "/dashboard/research-contribution",
    );
    expect(patientRoutes.researchContributionReceipt("consent-1")).toBe(
      "/dashboard/research-contribution/receipt/consent-1",
    );
  });

  it("builds support hub paths", () => {
    expect(supportRoutes.hub()).toBe("/dashboard/support");
    expect(supportRoutes.queue()).toBe("/dashboard/support/queue");
    expect(supportRoutes.patients()).toBe("/dashboard/support/patients");
    expect(supportRoutes.tasks()).toBe("/dashboard/support/tasks");
    expect(supportRoutes.messages()).toBe("/dashboard/support/messages");
  });

  it("builds support patient workspace paths", () => {
    expect(supportPatientRoutes.workspace("patient-1")).toBe(
      "/dashboard/support/patients/patient-1",
    );
    expect(supportPatientRoutes.documents("patient-1")).toBe(
      "/dashboard/support/patients/patient-1/documents",
    );
    expect(supportPatientRoutes.documentPreview("patient-1", "doc-1")).toBe(
      "/dashboard/support/patients/patient-1/documents/doc-1/preview",
    );
    expect(supportPatientRoutes.taskActivity("patient-1", "task-1")).toBe(
      "/dashboard/support/patients/patient-1/tasks/task-1/activity",
    );
    expect(supportPatientRoutes.researchContribution("patient-1")).toBe(
      "/dashboard/support/patients/patient-1/research-contribution",
    );
    expect(
      supportPatientRoutes.researchContributionReceipt(
        "patient-1",
        "consent-1",
      ),
    ).toBe(
      "/dashboard/support/patients/patient-1/research-contribution/receipt/consent-1",
    );
  });

  it("builds managed patient workspace paths", () => {
    expect(managedPatientRoutes.workspace("proxy-1")).toBe(
      "/dashboard/managed-patients/proxy-1",
    );
    expect(managedPatientRoutes.documents("proxy-1")).toBe(
      "/dashboard/managed-patients/proxy-1/documents",
    );
    expect(managedPatientRoutes.document("proxy-1", "doc-1")).toBe(
      "/dashboard/managed-patients/proxy-1/documents/doc-1",
    );
    expect(managedPatientRoutes.settings("proxy-1")).toBe(
      "/dashboard/managed-patients/proxy-1/settings",
    );
  });
});
