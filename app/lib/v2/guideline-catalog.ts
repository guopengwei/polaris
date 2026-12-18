import {
  NCCN_GUIDELINE_IDS,
  resolveCanonicalNccnGuidelineId,
} from "../guidelines/nccn-ids";

// The former combined booklet is a redirect to two separate guidelines.
export const reviewGuidelines = NCCN_GUIDELINE_IDS.filter(
  (id) => id !== "NCCN Guidelines for Hepatobiliary Cancers",
);

export function suggestedGuideline(condition: string | null | undefined) {
  const id = condition && resolveCanonicalNccnGuidelineId(condition);
  return id && reviewGuidelines.includes(id) ? id : null;
}
