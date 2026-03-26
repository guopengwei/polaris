import { act, create } from "react-test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";

const mockSubmit = vi.fn();

// biome-ignore lint/suspicious/noExplicitAny: mock
vi.mock("~/components/ui/alert-dialog", () => ({
  // biome-ignore lint/suspicious/noExplicitAny: mock
  AlertDialog: ({ children, open }: any) =>
    open ? <div>{children}</div> : null,
  // biome-ignore lint/suspicious/noExplicitAny: mock
  AlertDialogAction: ({ children, onClick }: any) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  // biome-ignore lint/suspicious/noExplicitAny: mock
  AlertDialogCancel: ({ children, onClick }: any) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  // biome-ignore lint/suspicious/noExplicitAny: mock
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  // biome-ignore lint/suspicious/noExplicitAny: mock
  AlertDialogDescription: ({ children }: any) => <div>{children}</div>,
  // biome-ignore lint/suspicious/noExplicitAny: mock
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  // biome-ignore lint/suspicious/noExplicitAny: mock
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  // biome-ignore lint/suspicious/noExplicitAny: mock
  AlertDialogTitle: ({ children }: any) => <div>{children}</div>,
}));

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useFetcher: () => ({
      state: "idle",
      data: undefined,
      submit: mockSubmit,
    }),
  };
});

describe("professional membership toggle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits immediately when granting membership", async () => {
    const { ProfessionalMembershipToggle } = await import(
      "~/components/admin/caregivers/professional-membership-toggle"
    );

    let renderer: ReturnType<typeof create> | undefined;
    act(() => {
      renderer = create(
        <I18nProvider language="en" dictionary={en}>
          <ProfessionalMembershipToggle
            caregiverId="caregiver-1"
            initialProfessional={false}
            membershipLabel={en.admin.caregivers.detail.professionalLabel}
            onUpdated={() => {}}
            onBusyChange={() => {}}
          />
        </I18nProvider>,
      );
    });

    if (!renderer) throw new Error("renderer undefined");

    const toggle = renderer.root.find(
      (node) =>
        node.props?.checked === false &&
        typeof node.props?.onCheckedChange === "function",
    );

    act(() => {
      toggle.props.onCheckedChange(true);
    });

    const call = mockSubmit.mock.calls[0];
    if (!call) throw new Error("mockSubmit not called");
    const formData = call[0] as FormData;

    expect(formData.get("intent")).toBe("admin:caregiver:update");
    expect(formData.get("caregiverId")).toBe("caregiver-1");
    expect(formData.get("isProfessional")).toBe("true");
  });

  it("requires confirmation before revoking membership", async () => {
    const { ProfessionalMembershipToggle } = await import(
      "~/components/admin/caregivers/professional-membership-toggle"
    );

    let renderer: ReturnType<typeof create> | undefined;
    act(() => {
      renderer = create(
        <I18nProvider language="en" dictionary={en}>
          <ProfessionalMembershipToggle
            caregiverId="caregiver-1"
            initialProfessional={true}
            membershipLabel={en.admin.caregivers.detail.professionalLabel}
            onUpdated={() => {}}
            onBusyChange={() => {}}
          />
        </I18nProvider>,
      );
    });

    if (!renderer) throw new Error("renderer undefined");

    const toggle = renderer.root.find(
      (node) =>
        node.props?.checked === true &&
        typeof node.props?.onCheckedChange === "function",
    );

    act(() => {
      toggle.props.onCheckedChange(false);
    });

    expect(mockSubmit).not.toHaveBeenCalled();

    const confirm = renderer.root.findByProps({
      children: en.admin.caregivers.table.membershipDialog.confirm,
    });

    act(() => {
      confirm.props.onClick();
    });

    const call = mockSubmit.mock.calls[0];
    if (!call) throw new Error("mockSubmit not called");
    const formData = call[0] as FormData;
    expect(formData.get("isProfessional")).toBe("false");
  });
});
