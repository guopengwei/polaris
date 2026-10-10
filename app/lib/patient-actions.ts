import { z } from "zod/v3";
import {
  clinicalReviewDateSchema,
  documentReviewFactsSchema,
} from "./documents/review-facts";

export const patientDecisionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("document_date"),
    date: clinicalReviewDateSchema,
    appliesToUndated: z.literal(true),
  }),
  z.object({
    type: z.literal("condition"),
    label: z.string().trim().min(1).max(500),
    provenance: z.enum(["record", "personal_knowledge"]),
    sourceDocumentId: z.string().optional(),
    sourceJobId: z.string().optional(),
    reason: z.string().trim().min(1).max(2000),
  }),
  z.object({
    type: z.literal("document"),
    markdown: z.string().trim().min(1).max(200000),
    facts: documentReviewFactsSchema,
    reason: z.string().trim().min(1).max(2000),
  }),
  z.object({
    type: z.literal("guideline"),
    guidelineId: z.string().trim().min(1).max(300),
    reason: z.string().trim().min(1).max(2000),
  }),
  z.object({
    type: z.literal("exclude"),
    reason: z.string().trim().min(1).max(2000),
  }),
  z.object({
    type: z.literal("historical_only"),
    reason: z.string().trim().min(1).max(2000),
  }),
  z.object({
    type: z.literal("regenerate"),
    reason: z.string().trim().min(1).max(2000),
  }),
]);
export type PatientDecision = z.infer<typeof patientDecisionSchema>;
export type PatientActionKind =
  | "condition"
  | "document"
  | "guideline"
  | "dependency"
  | "failure"
  | "historical"
  | "trial"
  | "access"
  | "consent"
  | "credits"
  | "configuration";
export type PatientAction = {
  id: string;
  kind: PatientActionKind;
  reasonCode: string;
  group: "input" | "service" | "resolved";
  revision: number;
  fingerprint: string;
  affectedWork: string[];
  sourceDocumentIds: string[];
  sourceDocumentTitle?: string | null;
  canResolve: boolean;
  canRetry: boolean;
  canExclude: boolean;
  nextRetryAt: string | null;
  cost: number;
  pendingApplication?: boolean;
  excluded?: boolean;
  prerequisiteIssueId?: string;
  taskId: string | null;
  itemId: string | null;
  refreshId: string | null;
};
export type PatientActions = {
  patientId: string;
  issues: PatientAction[];
  counts: { input: number; service: number; resolved: number; total: number };
  signature: string;
};
