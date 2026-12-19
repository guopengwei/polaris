import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { type Lab, labSeries } from "~/lib/v2/lab-series";
import { LabChart } from "~/v2/lab-chart";

it("supports keyboard and touch and suppresses the band for changing intervals", () => {
  const row: Lab = {
    id: "a",
    origin: "manual",
    name: "A",
    normalized: "A",
    date: "2026-01-01",
    kind: "numeric",
    token: "3.00",
    value: 3,
    low: 1,
    high: 4,
    unit: "mg",
    panel: null,
    comparator: null,
    flag: null,
  };
  const series = labSeries([
    row,
    { ...row, id: "b", date: "2026-03-04", high: 6 },
  ])[0]!;
  const { container } = render(<LabChart series={series} />);
  expect(container.querySelector("rect")).toBeNull();
  const points = screen.getAllByRole("button");
  fireEvent.focus(points[1]!);
  expect(screen.getByRole("status").textContent).toContain("2026-03-04");
  fireEvent.click(points[0]!);
  expect(screen.getByRole("status").textContent).toContain("3.00 mg");
});
