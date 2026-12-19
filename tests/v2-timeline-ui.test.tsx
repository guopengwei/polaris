import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Timeline } from "~/v2/timeline";

it("shares filtering between the track and months and shows unknown dates separately", () => {
  const row = {
    title: "Biopsy",
    type: "pathology",
    origin: "gemini",
    description: "pending",
    id: "a",
    date: null,
  } as const;
  render(
    <Timeline
      caseId="mei"
      refresh={vi.fn()}
      rows={[{ ...row, date: "2026-03-01", title: "Scan", id: "b" }, row]}
    />,
  );
  expect(screen.getAllByText(/Date unknown/).length).toBeGreaterThan(0);
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "scan" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Track" }));
  expect(screen.queryByText("Biopsy")).toBeNull();
  expect(screen.getByText("Scan")).toBeTruthy();
});
