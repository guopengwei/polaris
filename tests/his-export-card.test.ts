import { describe, expect, it } from "vitest";
import { formatHisExportClipboardValue } from "~/components/explore/his-export-card";
import { HIS_EXPORT_REVIEW_WARNING } from "~/lib/pro-reports/his-export";

describe("HIS export clipboard safety", () => {
  it("prefixes copied structured fields with the clinician-review warning", () => {
    expect(formatHisExportClipboardValue("Stage IIIA")).toBe(
      `${HIS_EXPORT_REVIEW_WARNING} Stage IIIA`,
    );
  });
});
