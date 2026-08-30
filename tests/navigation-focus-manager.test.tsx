import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NavigationFocusManager } from "~/components/navigation-focus-manager";

function Harness() {
  const navigate = useNavigate();
  return (
    <>
      <button type="button" onClick={() => navigate("/next")}>
        Next
      </button>
      <button type="button" onClick={() => navigate("/start#details")}>
        Hash
      </button>
      <main id="app-main-content" tabIndex={-1}>
        Content
      </main>
      <NavigationFocusManager />
    </>
  );
}

describe("NavigationFocusManager", () => {
  afterEach(() => vi.restoreAllMocks());

  it("ignores initial load and hash-only movement", () => {
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    render(
      <MemoryRouter initialEntries={["/start"]}>
        <Harness />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Hash" }));
    expect(focus).not.toHaveBeenCalled();
  });

  it("focuses main and announces the title after pathname navigation", () => {
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    document.title = "Next page · Polaris";
    render(
      <MemoryRouter initialEntries={["/start"]}>
        <Harness />
      </MemoryRouter>,
    );

    act(() => fireEvent.click(screen.getByRole("button", { name: "Next" })));

    expect(document.activeElement).toBe(screen.getByRole("main"));
    expect(
      screen.getByText("Next page · Polaris").getAttribute("aria-live"),
    ).toBe("polite");
  });
});
