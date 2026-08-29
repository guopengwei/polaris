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

import { ErrorList, PasswordField } from "~/components/forms";

describe("ErrorList", () => {
  it("announces validation changes without interrupting the user", () => {
    render(<ErrorList id="email-error" errors={["Enter a valid email."]} />);

    const errors = screen.getByText("Enter a valid email.").closest("ul");
    expect(errors?.getAttribute("aria-live")).toBe("polite");
    expect(errors?.getAttribute("aria-atomic")).toBe("true");
  });
});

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

  it("keeps helper and validation descriptions connected", () => {
    render(
      <>
        <p id="password-help">Use a strong password.</p>
        <PasswordField
          labelProps={{ children: "Password" }}
          inputProps={{
            name: "password",
            "aria-describedby": "password-help",
          }}
          errors={["Password is too short."]}
        />
      </>,
    );

    const input = screen.getByLabelText("Password");
    const describedBy = input.getAttribute("aria-describedby")?.split(" ");
    expect(describedBy).toContain("password-help");
    expect(describedBy).toContain(`${input.id}-error`);
  });
});
