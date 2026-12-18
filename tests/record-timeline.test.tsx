import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { fixtureRows } from "~/lib/v2/evidence";
import { Language } from "~/v2/language";
import { RecordTimeline } from "~/v2/record-timeline";

const later = {
  id: "a",
  quoteStart: 8,
  date: "2026-01-01",
  rows: fixtureRows(
    "📎\n令和8年11月14日 | Sample | 7.20 | mg/L | uncertain\n2026-11-14 | Sample | +7.00 | mg/L | reported",
  ),
};
const earlier = {
  id: "b",
  quoteStart: 0,
  date: "2026-12-01",
  rows: fixtureRows(
    "2026-10-10 | Sample | 3.50 | mg/L | reported\n2026-09-09 | Sample | 5 | mg/l | reported\n2026-08-08 | Other | 56 | mg/L | reported",
  ),
};

it("orders rows by their own dates, preserves equal dates and exact units and links to each assignment", () => {
  render(<RecordTimeline assignments={[later, earlier]} />);
  expect(screen.getAllByRole("table")).toHaveLength(3);
  const table = within(screen.getByRole("table", { name: "Sample · mg/L" }));
  const rows = table.getAllByRole("row").slice(1);
  expect(
    rows.map((row) => within(row).getByRole("link").getAttribute("href")),
  ).toEqual(["#work-b", "#work-a", "#work-a"]);
  expect(rows[0]?.textContent).toContain("3.50");
  expect(rows[1]?.textContent).toContain("7.20");
  expect(rows[1]?.textContent).toContain("Uncertain");
  expect(rows[1]?.textContent).toContain("令和8年11月14日");
  expect(rows[1]?.textContent).toContain("2026-11-14");
  expect(rows[1]?.textContent).toContain("11–55");
  expect(rows[2]?.textContent).toContain("+7.00");
});

it("drops the source, count and links immediately on loss of assignment", () => {
  const view = (assignments: (typeof earlier)[]) => (
    <Language.Provider value="ar">
      <RecordTimeline assignments={assignments} />
    </Language.Provider>
  );
  const { rerender, container } = render(view([later, earlier]));
  expect(screen.getAllByRole("link")).toHaveLength(5);
  rerender(view([later]));
  expect(screen.getAllByRole("link")).toHaveLength(2);
  expect(container.innerHTML).not.toContain("Other");
  expect(container.innerHTML).not.toContain("work-b");
  expect(container.innerHTML).not.toContain("2026-12-01");
  rerender(view([]));
  expect(container.innerHTML).toBe("");
});

it("keeps current replies visible and moves older replies under the reviewed excerpt after correction", async () => {
  const { ReviewHistory } = await import("~/v2/review-history");
  const previous = {
    id: "first",
    document: "doc",
    revision: 2,
    kind: "review",
    author: "Mei",
    recorded: 1760000000,
    date: "2026-11-11",
    dateStart: null,
    originalDate: "2026-11-11",
    quote: "First excerpt",
    quoteStart: 0,
    replies: [
      {
        id: "latest",
        decision: "first",
        author: "Nora",
        recorded: 1760000002,
        text: "Second reply",
      },
      {
        id: "earlier",
        decision: "first",
        author: "Uma",
        recorded: 1760000001,
        text: "First reply",
      },
    ],
  };
  const next = {
    ...previous,
    id: "next",
    revision: 3,
    date: "2026-11-12",
    quote: "New excerpt",
    replies: [],
  };
  const { rerender } = render(
    <ReviewHistory current="first" history={[previous]} />,
  );
  const active = within(
    screen.getByRole("region", { name: "Physician replies" }),
  );
  expect(
    active
      .getAllByRole("article")
      .map((a) => a.querySelector("bdi")?.textContent),
  ).toEqual(["Nora", "Uma"]);
  expect(active.getByText("First reply")).toBeTruthy();
  expect(active.getByText("Source revision 2")).toBeTruthy();
  expect(active.getByText("2026-11-11")).toBeTruthy();
  expect(
    active.getAllByRole("article")[0]?.querySelector("time")?.dateTime,
  ).toBe(new Date(1760000002000).toISOString());
  // A new correction reached history between the document and history reads.
  rerender(<ReviewHistory current="first" history={[next, previous]} />);
  expect(
    screen.queryByRole("region", { name: "Physician replies" }),
  ).toBeNull();
  rerender(<ReviewHistory current="next" history={[next, previous]} />);
  expect(
    screen.queryByRole("region", { name: "Physician replies" }),
  ).toBeNull();
  const earlier = screen.getByText("First reply").closest("details");
  expect(earlier?.open).toBe(false);
  expect(earlier?.textContent).toContain("Replies to an earlier version");
  expect(
    screen
      .getByText("First reply")
      .closest("article")
      ?.parentElement?.closest("article")?.textContent,
  ).toContain(previous.quote);
  rerender(<ReviewHistory current={null} history={[]} />);
  expect(screen.queryByText("First reply")).toBeNull();
  expect(screen.queryByText("Review history")).toBeNull();
});
