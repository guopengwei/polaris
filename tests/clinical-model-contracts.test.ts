import { MODEL_NAME } from "@workers/guideline/shared";
import { SECOND_OPINION_MODEL } from "@workers/second-opinion/shared";
import { SEARCH_MODEL } from "@workers/trial-matcher/constants";
import { expect, it } from "vitest";
import {
  DEEP_SEARCH_FINAL_REPORT_MODEL,
  DEEP_SEARCH_MODEL,
} from "~/lib/constants/deep-search";
import { MOLECULAR_TUMOR_BOARD_MODEL } from "~/lib/constants/molecular-tumor-board";
import releases from "../config/release-contracts.json";

it.each([
  ["guideline_analysis", MODEL_NAME],
  ["guideline_recommendation", MODEL_NAME],
  ["molecular_tumor_board", MOLECULAR_TUMOR_BOARD_MODEL],
  ["second_opinion", SECOND_OPINION_MODEL],
  ["deep_search", DEEP_SEARCH_MODEL],
  ["deep_search", DEEP_SEARCH_FINAL_REPORT_MODEL],
  ["trial_candidate_assessment", SEARCH_MODEL],
] as const)("matches the released %s model", (family, model) => {
  expect(model).toBe(releases.families[family].model);
});
