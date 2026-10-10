import { expect, it } from "vitest";
import { getTimelineDisplayText } from "~/lib/services/patient-dashboard/timeline-language";

const original = { title: "生化检验", description: "血糖升高" };
const row = {
  ...original,
  metadata: JSON.stringify({
    displayTranslations: {
      en: {
        sourceTitle: original.title,
        sourceDescription: original.description,
        title: "Biochemistry testing",
        description: "Elevated blood glucose",
        automatedTranslation: true,
        generatedAt: "2026-10-10T00:00:00Z",
      },
    },
  }),
};
it("shows an English derivative without rewriting the source or clinical fields", () => {
  expect(getTimelineDisplayText(row, "en")).toEqual({
    title: "Biochemistry testing",
    description: "Elevated blood glucose",
    automatedTranslation: true,
  });
  expect(row.title).toBe(original.title);
  expect(getTimelineDisplayText(row, "zh")).toEqual(original);
});
it("rejects stale and malformed display derivatives", () => {
  expect(getTimelineDisplayText({ ...row, title: "changed" }, "en")).toEqual({
    ...original,
    title: "changed",
  });
  for (const metadata of [
    null,
    "broken",
    "{}",
    '{"displayTranslations":{"en":{"title":"wrong"}}}',
  ])
    expect(getTimelineDisplayText({ ...row, metadata }, "en")).toEqual(
      original,
    );
});
