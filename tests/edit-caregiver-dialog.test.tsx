import type React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "~/lib/i18n/context";
import { en } from "~/lib/i18n/locales/en";
import type { AdminCaregiverDetail } from "~/lib/services/admin-caregivers.server";
import type { AdminCaregiverActionResponse } from "~/types/admin-caregivers";

const toastSuccess = vi.fn();
const toastError = vi.fn();
const useFetcherMock = vi.fn();

const mockFetcher: {
  state: "idle" | "loading" | "submitting";
  data: AdminCaregiverActionResponse | undefined;
  submit: ReturnType<typeof vi.fn>;
  Form: (props: React.ComponentProps<"form">) => React.JSX.Element;
} = {
  state: "idle",
  data: undefined,
  submit: vi.fn(),
  Form: ({ children, ...props }) => <form {...props}>{children}</form>,
};

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useFetcher: (...args: unknown[]) => useFetcherMock(...args),
  };
});

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccess,
    error: toastError,
  },
}));

vi.mock("@conform-to/react", () => ({
  getFormProps: () => ({}),
  getInputProps: (field: {
    id: string;
    initialValue?: string;
    name: string;
  }) => ({
    id: field.id,
    name: field.name,
    defaultValue: field.initialValue,
  }),
  useForm: (options: {
    defaultValue?: Record<string, string | undefined>;
    id: string;
  }) => {
    const defaultValue = options.defaultValue ?? {};
    const field = (name: string) => ({
      errors: undefined,
      id: name,
      initialValue: defaultValue[name],
      name,
    });

    return [
      { id: options.id },
      {
        caregiverId: field("caregiverId"),
        email: field("email"),
        intent: field("intent"),
        isProfessional: field("isProfessional"),
        name: field("name"),
        role: field("role"),
      },
    ] as const;
  },
}));

vi.mock("@conform-to/zod", () => ({
  getZodConstraint: () => ({}),
  parseWithZod: vi.fn(),
}));

vi.mock("~/components/forms", () => ({
  ErrorList: () => null,
}));

vi.mock("~/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));

vi.mock("~/components/ui/input", () => ({
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} />
  ),
}));

vi.mock("~/components/ui/label", () => ({
  Label: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>{children}</div>
  ),
}));

vi.mock("~/components/ui/responsive-dialog", () => ({
  ResponsiveDialog: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ResponsiveDialogContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ResponsiveDialogDescription: ({
    children,
  }: {
    children: React.ReactNode;
  }) => <div>{children}</div>,
  ResponsiveDialogFooter: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ResponsiveDialogHeader: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ResponsiveDialogTitle: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ResponsiveDialogTrigger: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("~/components/ui/select", () => ({
  Select: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectItem: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectTrigger: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectValue: () => null,
}));

vi.mock("~/components/ui/switch", () => ({
  Switch: ({
    checked,
    id,
    onCheckedChange,
  }: {
    checked: boolean;
    id: string;
    onCheckedChange: (checked: boolean) => void;
  }) => (
    <input
      checked={checked}
      id={id}
      onChange={(event) => onCheckedChange(event.target.checked)}
      type="checkbox"
    />
  ),
}));

describe("EditCaregiverDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetcher.state = "idle";
    mockFetcher.data = undefined;
    useFetcherMock.mockReturnValue(mockFetcher);
  });

  it("consumes a successful update response only once across rerenders", async () => {
    const { EditCaregiverDialog } = await import(
      "~/components/admin/caregivers/edit-caregiver-dialog"
    );

    const caregiver = {
      id: "caregiver-1",
      name: "KC Chan",
      email: "kc@example.com",
      emailVerified: true,
      role: "caregiver_support",
      isProfessional: false,
      banned: false,
      createdAt: new Date("2026-03-01T00:00:00.000Z"),
      updatedAt: new Date("2026-03-01T00:00:00.000Z"),
      patients: { active: 0, pending: 0 },
      professionalGrantedBy: null,
      professionalGrantedAt: null,
      professionalGrantedByName: null,
      connections: [],
    } as AdminCaregiverDetail;

    let renderer: ReactTestRenderer | undefined;
    const firstOnSuccess = vi.fn();

    act(() => {
      renderer = create(
        <I18nProvider language="en" dictionary={en}>
          <EditCaregiverDialog
            caregiver={caregiver}
            onSuccess={firstOnSuccess}
          />
        </I18nProvider>,
      );
    });

    if (!renderer) {
      throw new Error("renderer not created");
    }
    const rendered = renderer;

    const successResponse = { status: "success" } as const;
    mockFetcher.data = successResponse;

    act(() => {
      rendered.update(
        <I18nProvider language="en" dictionary={en}>
          <EditCaregiverDialog
            caregiver={caregiver}
            onSuccess={firstOnSuccess}
          />
        </I18nProvider>,
      );
    });

    expect(toastSuccess).toHaveBeenCalledTimes(1);
    expect(firstOnSuccess).toHaveBeenCalledTimes(1);

    const secondOnSuccess = vi.fn();

    act(() => {
      rendered.update(
        <I18nProvider language="en" dictionary={en}>
          <EditCaregiverDialog
            caregiver={caregiver}
            onSuccess={secondOnSuccess}
          />
        </I18nProvider>,
      );
    });

    expect(toastSuccess).toHaveBeenCalledTimes(1);
    expect(firstOnSuccess).toHaveBeenCalledTimes(1);
    expect(secondOnSuccess).not.toHaveBeenCalled();
    expect(toastError).not.toHaveBeenCalled();
  });
});
