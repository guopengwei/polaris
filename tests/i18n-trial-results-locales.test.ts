import { describe, expect, it } from "vitest";

import { SUPPORTED_LANGUAGE_CODES } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";

describe("Clinical Trial Results locale contract", () => {
  it.each(SUPPORTED_LANGUAGE_CODES)(
    "provides the governed results experience fallback for %s",
    (language) => {
      const copy =
        getMergedDictionary(language).dashboard.trials.resultsExperience;

      expect(copy.title).toBeTruthy();
      expect(copy.snapshotTemplate).toContain("{date}");
      expect(copy.score.valueTemplate).toContain("{score}");
      expect(copy.evidence.exclusionConcern).toBeTruthy();
      expect(copy.exports.copyShortlist).toContain("{count}");
    },
  );
});
