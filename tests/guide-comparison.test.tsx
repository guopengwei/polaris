import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { GuideComparison } from "~/v2/guide-sharing";

function edition(id: string, target: string) {
  return {
    id,
    artifact: "guide-" + id,
    published: 1797544273,
    citations: [
      { quote: "Matching text", helper: false, target, date: "2026-12-01" },
    ],
  };
}

it("pins two exact reviews across refreshes, clears a revoked choice and resets on close", () => {
  const initial = [
    edition("c", "work-2"),
    edition("b", "work-1"),
    edition("a", "work-1"),
  ];
  const view = (editions: typeof initial) => (
    <GuideComparison caseId="mei" editions={editions} />
  );
  const { container, rerender } = render(view(initial));
  const toggle = (open: boolean) => {
    const panel = container.querySelector("details");
    if (!panel) throw new Error("Missing comparison");
    panel.open = open;
    fireEvent(panel, new Event("toggle"));
  };
  toggle(true);
  expect(screen.getAllByText("Only in this version")).toHaveLength(2);
  const second = () => {
    const element = screen.getByLabelText("Second version");
    if (!(element instanceof HTMLSelectElement))
      throw new Error("Missing picker");
    return element;
  };
  expect(second().value).toBe("c");
  expect(
    second().querySelector("option[value=b]")?.hasAttribute("disabled"),
  ).toBe(true);
  fireEvent.change(second(), { target: { value: "a" } });
  expect(screen.getAllByText("In both versions")).toHaveLength(2);
  const more = [edition("d", "work-3"), ...initial];
  rerender(view(more));
  expect(second().value).toBe("a");
  rerender(view(more.slice(0, 3)));
  expect(second().value).toBe("");
  expect(container.innerHTML).not.toContain("guide-a");
  expect(container.querySelectorAll("article")).toHaveLength(0);
  toggle(false);
  toggle(true);
  expect(second().value).toBe("d");
  rerender(view(more.slice(0, 1)));
  expect(container.innerHTML).toBe("");
  rerender(view(more));
  expect(container.querySelectorAll("article")).toHaveLength(0);
});
