import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: {
      passwordField: {
        show: "Show password",
        hide: "Hide password",
      },
      status: {
        loadingIndicator: "Loading",
      },
    },
  }),
}));

import { PasswordField } from "~/components/forms";

describe("PasswordField", () => {
  it("keeps the visibility toggle keyboard reachable", async () => {
    const user = userEvent.setup();

    render(
      <PasswordField
        labelProps={{ children: "Password" }}
        inputProps={{ name: "password" }}
      />,
    );

    const input = screen.getByLabelText("Password") as HTMLInputElement;

    await user.tab();
    expect(document.activeElement).toBe(input);

    await user.tab();

    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(document.activeElement).toBe(toggle);

    await user.keyboard("{Enter}");

    expect(input.type).toBe("text");
    expect(toggle.getAttribute("aria-label")).toBe("Hide password");
  });
});
