import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

vi.mock("~/components/ui/alert-dialog", () => ({
  // biome-ignore lint/suspicious/noExplicitAny: test double
  AlertDialog: ({ children, open }: any) =>
    open ? <div>{children}</div> : null,
  // biome-ignore lint/suspicious/noExplicitAny: test double
  AlertDialogAction: ({ children, onClick }: any) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  // biome-ignore lint/suspicious/noExplicitAny: test double
  AlertDialogCancel: ({ children, onClick }: any) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  // biome-ignore lint/suspicious/noExplicitAny: test double
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  // biome-ignore lint/suspicious/noExplicitAny: test double
  AlertDialogDescription: ({ children }: any) => <div>{children}</div>,
  // biome-ignore lint/suspicious/noExplicitAny: test double
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  // biome-ignore lint/suspicious/noExplicitAny: test double
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  // biome-ignore lint/suspicious/noExplicitAny: test double
  AlertDialogTitle: ({ children }: any) => <div>{children}</div>,
}));

describe("professional membership toggle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls onChange immediately when granting membership", async () => {
    const { ProfessionalMembershipToggle } = await import(
      "~/components/admin/caregivers/professional-membership-toggle"
    );
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <I18nProvider language="en" dictionary={en}>
        <ProfessionalMembershipToggle
          checked={false}
          membershipLabel={en.admin.caregivers.detail.professionalLabel}
          onChange={onChange}
        />
      </I18nProvider>,
    );

    await user.click(
      screen.getByRole("switch", {
        name: en.admin.caregivers.detail.professionalLabel,
      }),
    );

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("requires confirmation before revoking membership", async () => {
    const { ProfessionalMembershipToggle } = await import(
      "~/components/admin/caregivers/professional-membership-toggle"
    );
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <I18nProvider language="en" dictionary={en}>
        <ProfessionalMembershipToggle
          checked={true}
          membershipLabel={en.admin.caregivers.detail.professionalLabel}
          onChange={onChange}
        />
      </I18nProvider>,
    );

    await user.click(
      screen.getByRole("switch", {
        name: en.admin.caregivers.detail.professionalLabel,
      }),
    );

    expect(onChange).not.toHaveBeenCalled();

    const confirm = screen.getByRole("button", {
      name: en.admin.caregivers.table.membershipDialog.confirm,
    });

    await user.click(confirm);

    expect(onChange).toHaveBeenCalledWith(false);
  });
});
