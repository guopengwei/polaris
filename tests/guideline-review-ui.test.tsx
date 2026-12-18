import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GuidelineReview } from "~/v2/guideline-review";
import { PrivateSite } from "~/v2/language";

const post = vi.fn();
vi.mock("~/v2/session-view", () => ({ useViewPost: () => post }));
const review = {
  title: "Breast Cancer",
  version: "2.2026",
  edition: "digest",
  updatedAt: "February 27, 2026",
  sources: [
    {
      date: "2026-10-01",
      decision: "source",
      quote: "HER2 pending.",
      automatic: true,
    },
  ],
  omitted: 1,
  topics: [
    {
      key: "biomarkers",
      heading: "Biomarkers and Molecular Testing",
      subtopics: [],
      matches: [{ index: 0, terms: ["HER2"] }],
      passage: "Sample guideline passage.",
    },
    {
      key: "followUp",
      heading: "Surveillance",
      matches: [],
      subtopics: ["Monitoring"],
    },
  ],
};
afterEach(() => {
  cleanup();
  post.mockReset();
});
const save = vi.fn(async () => true);
function view(snapshot: string | null) {
  return (
    <PrivateSite.Provider value={true}>
      <GuidelineReview
        caseId="mei"
        snapshot={snapshot}
        suggested="Breast Cancer"
        save={save}
        busy={false}
      />
    </PrivateSite.Provider>
  );
}
it("reviews excerpts without calling Gemini, saves a question and clears the review on source change", async () => {
  post.mockResolvedValueOnce(Response.json(review));
  const { rerender } = render(view("s"));
  fireEvent.click(screen.getByRole("button", { name: "Review records" }));
  expect(await screen.findByText("Sample guideline passage.")).toBeTruthy();
  expect(
    screen.getByRole("link", { name: /View source/ }).getAttribute("href"),
  ).toBe("/cases/mei/records#decision-source");
  expect(post).toHaveBeenCalledTimes(1);
  expect(post.mock.calls[0]?.[0]).toBe("/api/cases/mei/guideline-review");
  fireEvent.click(screen.getByRole("button", { name: /Follow-up/ }));
  expect(screen.getByText("Monitoring")).toBeTruthy();
  fireEvent.click(
    screen.getByRole("button", { name: "Save question to Care Plan" }),
  );
  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      { kind: "question", text: expect.stringMatching(/follow-up/i) },
      expect.any(String),
    ),
  );
  rerender(view(null));
  expect(screen.queryByText("Surveillance")).toBeNull();
  expect(
    screen.getByRole("link", { name: /Records/ }).getAttribute("href"),
  ).toBe("/cases/mei/records");
});

it("requires explicit excerpt selection, binds questions to their citations and drops drafts when the guideline changes", async () => {
  post.mockResolvedValueOnce(Response.json(review)).mockResolvedValueOnce(
    Response.json({
      findings: [
        {
          source: 0,
          quote: "HER2 pending.",
          reference: "HER2 testing is discussed here.",
          heading: "Biomarkers",
          comparison: "The report gives no result yet.",
          question: "When will we review the result?",
        },
      ],
    }),
  );
  const { rerender } = render(view("snapshot"));
  fireEvent.click(screen.getByRole("button", { name: "Review records" }));
  fireEvent.click(await screen.findByText("Compare with Gemini"));
  const send = screen.getByRole("button", {
    name: "Send selected excerpts to Gemini",
  });
  expect(send.hasAttribute("disabled")).toBe(true);
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(send);
  expect(
    await screen.findByText("The report gives no result yet."),
  ).toBeTruthy();
  expect(JSON.parse(post.mock.calls[1]?.[1].body)).toEqual({
    guideline: "Breast Cancer",
    edition: "digest",
    decisions: ["source"],
    snapshot: "snapshot",
    language: "en",
    consent: true,
  });
  fireEvent.change(screen.getByRole("combobox"), {
    target: { value: "Colon Cancer" },
  });
  expect(screen.queryByText("The report gives no result yet.")).toBeNull();
  rerender(view("another"));
  expect(screen.queryByText("HER2 pending.")).toBeNull();
});
