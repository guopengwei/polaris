import type { SubmissionResult } from "@conform-to/react";

export type AdminPatientSubmissionResult = SubmissionResult<string[]>;

export type AdminPatientActionResponse = {
  status: "success" | "error";
  message?: string;
  submission?: AdminPatientSubmissionResult;
};
