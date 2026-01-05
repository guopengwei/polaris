import type { SubmissionResult } from "@conform-to/react";

export type AdminCaregiverSubmissionResult = SubmissionResult<string[]>;

export type AdminCaregiverActionResponse = {
  status: "success" | "error";
  message?: string;
  submission?: AdminCaregiverSubmissionResult;
};
