import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({ state: "idle" }));

vi.mock("react-router", () => ({
  useNavigation: () => navigation,
}));

vi.mock("spin-delay", () => ({
  useSpinDelay: (busy: boolean) => busy,
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: { status: { loading: "Loading" } },
  }),
}));

import { ProgressBar } from "~/components/progress-bar";
import { Progress } from "~/components/ui/progress";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("Progress", () => {
  beforeEach(() => {
    navigation.state = "idle";
  });

  it("clamps over-limit values before rendering the indicator transform", () => {
    render(<Progress aria-label="Upload progress" value={125} />);

    const indicator = screen.getByRole("progressbar")
      .firstElementChild as HTMLElement | null;

    expect(indicator?.style.transform).toBe("translateX(-0%)");
  });

  it("clamps negative values before rendering the indicator transform", () => {
    render(<Progress aria-label="Upload progress" value={-25} />);

    const indicator = screen.getByRole("progressbar")
      .firstElementChild as HTMLElement | null;

    expect(indicator?.style.transform).toBe("translateX(-100%)");
  });

  it("announces indeterminate navigation progress accessibly", () => {
    navigation.state = "loading";
    render(<ProgressBar />);

    const progressbar = screen.getByRole("progressbar", { name: "Loading" });
    expect(progressbar.getAttribute("aria-valuetext")).toBe("Loading");
    expect(progressbar.hasAttribute("aria-valuenow")).toBe(false);
  });
});
