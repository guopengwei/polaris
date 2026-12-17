import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Progress } from "~/components/ui/progress";

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("Progress", () => {
  it("clamps over-limit values before rendering the indicator transform", () => {
    render(<Progress aria-label="Upload progress" value={125} />);

    const indicator = screen.getByRole("progressbar")
      .firstElementChild as HTMLElement | null;

    expect(indicator?.style.transform).toMatch(/^translateX\(-?0%\)$/);
  });

  it("clamps negative values before rendering the indicator transform", () => {
    render(<Progress aria-label="Upload progress" value={-25} />);

    const indicator = screen.getByRole("progressbar")
      .firstElementChild as HTMLElement | null;

    expect(indicator?.style.transform).toBe("translateX(-100%)");
  });
});
