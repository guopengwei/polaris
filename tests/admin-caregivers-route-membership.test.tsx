import type React from "react";
import type { ReactTestRenderer } from "react-test-renderer";
import { act, create } from "react-test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRevalidate = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();
const useLoaderDataMock = vi.fn();
const useFetcherMock = vi.fn();
let capturedTableProps:
  | {
      data: Array<{ id: string; isProfessional: boolean }>;
      isMembershipUpdating: boolean;
      onMembershipChange: (
        caregiver: { id: string; isProfessional: boolean },
        nextValue: boolean,
      ) => void;
    }
  | undefined;

const createFetcher = {
  data: undefined as unknown,
  state: "idle" as "idle" | "loading" | "submitting",
  submit: vi.fn(),
};
const deleteFetcher = {
  data: undefined as unknown,
  state: "idle" as "idle" | "loading" | "submitting",
  submit: vi.fn(),
};
const membershipFetcher = {
  data: undefined as unknown,
  state: "idle" as "idle" | "loading" | "submitting",
  submit: vi.fn(),
};

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useLoaderData: () => useLoaderDataMock(),
    useFetcher: (...args: unknown[]) => useFetcherMock(...args),
    useRevalidator: () => ({ revalidate: mockRevalidate, state: "idle" }),
  };
});

vi.mock("sonner", () => ({
  toast: {
    success: toastSuccess,
    error: toastError,
  },
}));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: vi.fn(),
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn(),
}));

vi.mock("~/lib/services/admin-caregivers.server", () => ({
  createAdminCaregiver: vi.fn(),
  deleteAdminCaregiver: vi.fn(),
  getAdminCaregiverErrorStatus: vi.fn(),
  isAdminCaregiverErrorCode: vi.fn(),
  listAdminCaregivers: vi.fn(),
  updateAdminCaregiver: vi.fn(),
}));

vi.mock("~/components/admin/caregivers/caregivers-table", () => ({
  CaregiversTable: (props: {
    data: Array<{ id: string; isProfessional: boolean }>;
    isMembershipUpdating: boolean;
    onDelete: (caregiver: { id: string }) => void;
    onMembershipChange: (
      caregiver: { id: string; isProfessional: boolean },
      nextValue: boolean,
    ) => void;
  }) => {
    capturedTableProps = props;
    return <div>Caregivers Table</div>;
  },
}));

vi.mock("~/components/admin/caregivers/create-caregiver-dialog", () => ({
  CreateCaregiverDialog: () => <div>Create</div>,
}));

vi.mock("~/components/layout/page-header", () => ({
  PageHeader: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("~/components/ui/card", () => ({
  Card: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    admin: {
      caregivers: {
        activeRecordsTemplate: "{count} caregivers",
        pageTitle: "Caregivers",
        toasts: {
          deleted: "Deleted",
          deleteFailed: "Delete failed",
        },
        edit: {
          toasts: {
            updated: "Updated",
            updateFailed: "Update failed",
          },
        },
      },
    },
  }),
}));

vi.mock("~/lib/i18n/format", () => ({
  formatCountTranslation: (_template: string, count: number) =>
    `${count} caregivers`,
}));

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("AdminCaregiversRoute membership updates", () => {
  beforeEach(() => {
    capturedTableProps = undefined;
    mockRevalidate.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
    createFetcher.submit.mockReset();
    deleteFetcher.submit.mockReset();
    membershipFetcher.submit.mockReset();
    createFetcher.state = "idle";
    deleteFetcher.state = "idle";
    membershipFetcher.state = "idle";
    createFetcher.data = undefined;
    deleteFetcher.data = undefined;
    membershipFetcher.data = undefined;
    useLoaderDataMock.mockReturnValue({
      caregivers: [
        {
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
        },
      ],
    });
    useFetcherMock.mockImplementation((options?: { key?: string }) => {
      switch (options?.key) {
        case "admin-caregiver-create":
          return createFetcher;
        case "admin-caregiver-delete":
          return deleteFetcher;
        case "admin-caregiver-membership":
          return membershipFetcher;
        default:
          return membershipFetcher;
      }
    });
  });

  it("submits membership updates through the shared route fetcher", async () => {
    const { default: AdminCaregiversRoute } = await import(
      "~/routes/admin/caregivers"
    );

    act(() => {
      create(<AdminCaregiversRoute />);
    });

    act(() => {
      capturedTableProps?.onMembershipChange(
        {
          id: "caregiver-1",
          isProfessional: false,
        },
        true,
      );
    });

    expect(membershipFetcher.submit).toHaveBeenCalledTimes(1);
    const [formData, options] = membershipFetcher.submit.mock.calls[0] as [
      FormData,
      { method: string },
    ];
    expect(formData.get("intent")).toBe("admin:caregiver:update");
    expect(formData.get("caregiverId")).toBe("caregiver-1");
    expect(formData.get("isProfessional")).toBe("true");
    expect(options).toEqual({ method: "post" });
    expect(capturedTableProps?.data[0]?.isProfessional).toBe(true);
  });

  it("revalidates after a successful membership update", async () => {
    const { default: AdminCaregiversRoute } = await import(
      "~/routes/admin/caregivers"
    );

    let renderer: ReactTestRenderer | undefined;
    act(() => {
      renderer = create(<AdminCaregiversRoute />);
    });

    act(() => {
      capturedTableProps?.onMembershipChange(
        {
          id: "caregiver-1",
          isProfessional: false,
        },
        true,
      );
    });

    membershipFetcher.data = { status: "success" } as const;

    act(() => {
      renderer?.update(<AdminCaregiversRoute />);
    });

    expect(toastSuccess).toHaveBeenCalledWith("Updated");
    expect(mockRevalidate).toHaveBeenCalledTimes(1);
    expect(toastError).not.toHaveBeenCalled();
  });
});
