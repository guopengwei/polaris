import nccnGuidelines from "../../../config/nccn.json";

let cachedGuidelineIds: string[] | null = null;

export function getNccnGuidelineIds() {
  if (cachedGuidelineIds) return cachedGuidelineIds;
  cachedGuidelineIds = Object.keys(nccnGuidelines).sort();
  return cachedGuidelineIds;
}
