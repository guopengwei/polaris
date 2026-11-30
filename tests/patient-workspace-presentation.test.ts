import { expect, it } from "vitest";
import { en } from "~/lib/i18n/locales/en";
import {
  PATIENT_WORKSPACE_TAB_SEGMENTS,
  resolvePatientWorkspaceTab,
  supportWorkspaceHeading,
  supportWorkspaceTabPath,
} from "~/lib/patient-workspace-presentation";
import { supportPatientRoutes } from "~/lib/routes";

it("round trips all registered tab segments without changing an encoded identifier", () => {
  for (const tab of Object.keys(PATIENT_WORKSPACE_TAB_SEGMENTS) as Array<
    keyof typeof PATIENT_WORKSPACE_TAB_SEGMENTS
  >) {
    const path = supportWorkspaceTabPath("fixture%2Fid", tab);
    expect(path).toContain(supportPatientRoutes.workspace("fixture%2Fid"));
    expect(resolvePatientWorkspaceTab(path)).toBe(tab);
  }
});
it("labels nested support tabs and needs attention consistently", () => {
  const base = supportPatientRoutes.workspace("fixture");
  expect(supportWorkspaceHeading(base + "/reports/detail?filter=1", en)).toBe(
    en.supportWorkspace.layout.categories.clinical,
  );
  expect(supportWorkspaceHeading(base + "/professional-tools", en)).toBe(
    en.dashboard.caregiver.professionalTools.title,
  );
  expect(supportWorkspaceHeading(base + "/needs-attention", en)).toBe(
    en.attention.title,
  );
  expect(supportWorkspaceHeading("/dashboard/assistant", en)).toBeUndefined();
});
