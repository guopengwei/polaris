import { describe, expect, it } from "vitest";

import { KNOWN_LANGUAGE_CODES } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";

describe("Clinical Trial Results locale contract", () => {
  it.each(KNOWN_LANGUAGE_CODES)(
    "provides the governed results experience for locale %s",
    (language) => {
      const copy =
        getMergedDictionary(language).dashboard.trials.resultsExperience;

      expect(copy.title).toBeTruthy();
      expect(copy.runCurrentAssessment).toBeTruthy();
      expect(copy.snapshotTemplate).toContain("{date}");
      expect(copy.score.valueTemplate).toContain("{score}");
      expect(copy.evidence.exclusionConcern).toBeTruthy();
      expect(copy.filters.noCandidates).toBeTruthy();
      expect(copy.exports.copyShortlist).toContain("{count}");
      expect(
        getMergedDictionary(language).dashboard.trials.actions
          .currentAssessmentUnavailable,
      ).toBeTruthy();
    },
  );
});
