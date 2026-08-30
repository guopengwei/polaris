import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";
import { describe, expect, it, vi } from "vitest";

import { PageTransition } from "~/components/ui/page-transition";

vi.mock("~/hooks/use-reduced-motion", () => ({
  useReducedMotion: () => false,
}));

function Harness() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <button
        type="button"
        onClick={() => navigate("/report?view=clinical&section=variants")}
      >
        Change section
      </button>
      <button type="button" onClick={() => navigate("/other")}>
        Change page
      </button>
      <PageTransition className="page-transition" duration={250}>
        <output aria-label="location">
          {location.pathname}
          {location.search}
        </output>
      </PageTransition>
    </>
  );
}

describe("PageTransition", () => {
  it("does not fade the page for same-path report section changes", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/report?view=clinical&section=summary"]}>
        <Harness />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Change section" }));

    const transition = container.querySelector(".page-transition");
    expect(transition?.className).not.toContain("opacity-0");
    expect(screen.getByLabelText("location").textContent).toContain(
      "section=variants",
    );
  });

  it("animates the newly committed content for a real pathname change", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/report"]}>
        <Harness />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Change page" }));

    expect(screen.getByLabelText("location").textContent).toBe("/other");
    expect(container.querySelector(".page-transition")?.className).toContain(
      "animate-in",
    );
  });
});
