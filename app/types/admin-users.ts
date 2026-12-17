import type { SubmissionResult } from "@conform-to/react";

export type AdminUserSubmissionResult = SubmissionResult<string[]>;

export type AdminUserCreditsActionResponse = {
  status: "success" | "error";
  message?: string;
  userId?: string;
  operationId?: string;
  balance?: number;
  submission?: AdminUserSubmissionResult;
};
