import {
  processHisExportJob,
  processPatientEducationJob,
} from "@workers/pro-reports/index";
import { describe, expect, it } from "vitest";

describe("pro-report clinical release boundary", () => {
  it("rejects queued HIS exports before reading patient data", async () => {
    await expect(processHisExportJob()).rejects.toThrow(
      "HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE",
    );
  });

  it("rejects queued patient education before reading patient data", async () => {
    await expect(processPatientEducationJob()).rejects.toThrow(
      "PATIENT_EDUCATION_REQUIRES_CLINICIAN_RELEASE_GATE",
    );
  });
});
