import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const membershipToggleMock = vi.fn();
let isMobile = false;

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    // biome-ignore lint/suspicious/noExplicitAny: test double
    Link: ({ children }: any) => <a href="/">{children}</a>,
  };
});

vi.mock("~/hooks/use-mobile", () => ({
  useIsMobile: () => isMobile,
}));

vi.mock("~/components/admin/caregivers/professional-membership-toggle", () => ({
  ProfessionalMembershipToggle: (props: {
    checked: boolean;
    disabled?: boolean;
    membershipLabel?: string;
    onChange: (nextValue: boolean) => void;
  }) => {
    membershipToggleMock(props);
    return (
      <button
        type="button"
        onClick={() => props.onChange(!props.checked)}
        disabled={props.disabled}
      >
        {props.membershipLabel}
        {props.checked ? "Pro" : "Not Professional"}
      </button>
    );
  },
}));

describe("CaregiversTable membership controls", () => {
  beforeEach(() => {
    membershipToggleMock.mockReset();
    isMobile = false;
  });

  it("passes the membership label to the desktop control", async () => {
    const { CaregiversTable } = await import(
      "~/components/admin/caregivers/caregivers-table"
    );

    render(
      <I18nProvider language="en" dictionary={en}>
        <CaregiversTable
          data={[createCaregiver()]}
          onDelete={() => {}}
          onMembershipChange={() => {}}
          isMembershipUpdating={false}
        />
      </I18nProvider>,
    );

    expect(
      screen.getByText(en.admin.caregivers.detail.professionalLabel, {
        exact: false,
        selector: "button",
      }),
    ).toBeTruthy();

    expect(membershipToggleMock).toHaveBeenCalledWith(
      expect.objectContaining({
        membershipLabel: en.admin.caregivers.detail.professionalLabel,
      }),
    );
  });

  it("passes the membership label to the mobile control", async () => {
    isMobile = true;
    const { CaregiversTable } = await import(
      "~/components/admin/caregivers/caregivers-table"
    );

    render(
      <I18nProvider language="en" dictionary={en}>
        <CaregiversTable
          data={[createCaregiver()]}
          onDelete={() => {}}
          onMembershipChange={() => {}}
          isMembershipUpdating={false}
        />
      </I18nProvider>,
    );

    expect(
      screen.getByText(en.admin.caregivers.detail.professionalLabel, {
        exact: false,
        selector: "button",
      }),
    ).toBeTruthy();

    expect(membershipToggleMock).toHaveBeenCalledWith(
      expect.objectContaining({
        membershipLabel: en.admin.caregivers.detail.professionalLabel,
      }),
    );
  });
});

function createCaregiver() {
  return {
    id: "caregiver-1",
    name: "KC Chan",
    email: "kc@example.com",
    emailVerified: true,
    role: "caregiver_support" as const,
    isProfessional: false,
    banned: false,
    createdAt: new Date("2026-03-01T00:00:00.000Z"),
    updatedAt: new Date("2026-03-01T00:00:00.000Z"),
    patients: { active: 0, pending: 0 },
  };
}
