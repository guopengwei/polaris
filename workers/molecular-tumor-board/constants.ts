import { MTB_PROMPT_VERSIONS } from "~/lib/analysis-report/mtb-result";

export {
  MTB_PROMPT_VERSIONS,
  resolveMolecularTumorBoardReportVersions,
} from "~/lib/analysis-report/mtb-result";

import { getGovernedRetryDelaySeconds } from "../shared/retry-policy";

export const MOLECULAR_TUMOR_BOARD_QUEUE_NAME = "polaris-molecular-tumor-board";
export const MOLECULAR_TUMOR_BOARD_TASK_TYPE = "molecular_tumor_board";
export const MOLECULAR_TUMOR_BOARD_MODEL = "gemini-4-hydrogen" as const;
export const PROMPT_VERSION = MTB_PROMPT_VERSIONS.baseline;
export const ENHANCED_PROMPT_VERSION = MTB_PROMPT_VERSIONS.enhanced;
export const GROUNDED_PROMPT_VERSION = MTB_PROMPT_VERSIONS.grounded;
export const LEGACY_PROMPT_VERSION = MTB_PROMPT_VERSIONS.legacy;
export const MAX_QUEUE_ATTEMPTS = 3;
export function getRetryDelaySeconds(attempts: number, error?: Error): number {
  return getGovernedRetryDelaySeconds(attempts, error);
}
export const DEFAULT_MAX_PROCESSING_SECONDS = 45 * 60;
export const DEFAULT_MAX_TOTAL_SECONDS = 6 * 60 * 60;
export const MTB_PROMPT_V5_FLAG = "MTB_PROMPT_V5";
export const MTB_TWO_PASS_EXTRACTION_FLAG = "MTB_TWO_PASS_EXTRACTION";
