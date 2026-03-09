import type React from "react";
import type { ReactTestRenderer } from "react-test-renderer";
import { act, create } from "react-test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockSetSearchParams = vi.fn();
const mockRevalidate = vi.fn();
const mockFetcher = {
  state: "idle",
  data: undefined,
  formData: null,
  submit: vi.fn(),
};
let mockSearchParams = new URLSearchParams();
let capturedSidebarProps:
  | {
      onSelectThread: (threadId: string) => void;
    }
  | undefined;
let lastMessageListProps:
  | {
      hasMore: boolean;
      messages: Array<{ id: string }>;
      onLoadMore: () => Promise<void>;
    }
  | undefined;

vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router")>();
  return {
    ...actual,
    useFetcher: () => mockFetcher,
    useRevalidator: () => ({ revalidate: mockRevalidate }),
    useSearchParams: () => [mockSearchParams, mockSetSearchParams] as const,
  };
});

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("~/components/messaging/use-message-polling", () => ({
  useMessagePolling: vi.fn(),
}));

vi.mock("~/components/messaging/empty-states", () => ({
  EmptyThreads: () => <div>Empty Threads</div>,
  SelectThreadPlaceholder: () => <div>Select Thread</div>,
  EmptyThread: () => <div>Empty Thread</div>,
}));

vi.mock("~/components/messaging/redesign/conversation-layout", () => ({
  ConversationLayout: ({
    children,
    sidebar,
  }: {
    children: React.ReactNode;
    sidebar: React.ReactNode;
  }) => (
    <div>
      <div>{sidebar}</div>
      <div>{children}</div>
    </div>
  ),
}));

vi.mock("~/components/messaging/redesign/conversation-sidebar", () => ({
  ConversationSidebar: (props: {
    onSelectThread: (threadId: string) => void;
  }) => {
    capturedSidebarProps = props;
    return (
      <button type="button" onClick={() => props.onSelectThread("thread-2")}>
        pick
      </button>
    );
  },
}));

vi.mock("~/components/messaging/redesign/conversation-view", () => ({
  ConversationView: () => <div>Conversation View</div>,
}));

vi.mock("~/components/messaging/redesign/message-list", () => ({
  MessageList: (props: {
    hasMore: boolean;
    messages: Array<{ id: string }>;
    onLoadMore: () => Promise<void>;
  }) => {
    lastMessageListProps = props;
    return (
      <button type="button" onClick={() => void props.onLoadMore()}>
        load more
      </button>
    );
  },
}));

vi.mock("~/components/messaging/redesign/message-composer", () => ({
  MessageComposer: () => <div>Composer</div>,
}));

vi.mock("~/components/ui/avatar", () => ({
  Avatar: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AvatarFallback: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AvatarImage: () => null,
}));

vi.mock("~/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));

vi.mock("~/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  DropdownMenuItem: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: {
      status: { loadingIndicator: "Loading" },
    },
    dashboard: {
      messages: {
        toasts: {
          sent: "Sent",
          sentLive: "Message sent",
          sendFailed: "Send failed",
        },
        dropdown: {
          viewProfile: "View profile",
          archiveThread: "Archive thread",
          blockUser: "Block user",
        },
      },
    },
  }),
}));

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

describe("dashboard messages route", () => {
  beforeEach(() => {
    mockSetSearchParams.mockReset();
    mockRevalidate.mockReset();
    mockFetcher.submit.mockReset();
    mockFetcher.state = "idle";
    mockFetcher.data = undefined;
    mockFetcher.formData = null;
    mockSearchParams = new URLSearchParams();
    capturedSidebarProps = undefined;
    lastMessageListProps = undefined;
    vi.restoreAllMocks();
  });

  it("preserves includeArchived when selecting a thread", async () => {
    mockSearchParams = new URLSearchParams("includeArchived=true");
    const { default: MessagesRoute } = await import(
      "~/routes/dashboard/messages"
    );

    act(() => {
      create(
        <MessagesRoute
          loaderData={createLoaderData({ includeArchived: true })}
        />,
      );
    });

    act(() => {
      capturedSidebarProps?.onSelectThread("thread-2");
    });

    const nextParams = mockSetSearchParams.mock
      .calls[0]?.[0] as URLSearchParams;
    expect(nextParams.get("threadId")).toBe("thread-2");
    expect(nextParams.get("includeArchived")).toBe("true");
  });

  it("resets pagination state when the active thread changes", async () => {
    const actual = await vi.importActual<
      typeof import("~/components/messaging/redesign/conversation-view")
    >("~/components/messaging/redesign/conversation-view");
    const { ConversationView } = actual;

    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ messages: [createMessage("older-1")] }),
    }) as typeof fetch;

    let renderer: ReactTestRenderer | undefined;
    try {
      await act(async () => {
        renderer = create(
          <ConversationView
            thread={createThread({ id: "thread-1" })}
            messages={Array.from({ length: 100 }, (_, index) =>
              createMessage(`m-${index}`),
            )}
            userRole="patient"
            userId="patient-1"
            unreadCount={0}
            fetcher={mockFetcher as never}
          />,
        );
      });

      await act(async () => {
        await lastMessageListProps?.onLoadMore();
      });

      expect(lastMessageListProps?.messages).toHaveLength(101);

      await act(async () => {
        renderer?.update(
          <ConversationView
            thread={createThread({ id: "thread-2" })}
            messages={[createMessage("fresh-1")]}
            userRole="patient"
            userId="patient-1"
            unreadCount={0}
            fetcher={mockFetcher as never}
          />,
        );
      });

      expect(lastMessageListProps?.messages).toHaveLength(1);
      expect(lastMessageListProps?.hasMore).toBe(false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

function createLoaderData(
  overrides: Partial<{
    includeArchived: boolean;
  }> = {},
) {
  return {
    threads: [
      createThread({ id: "thread-1" }),
      createThread({ id: "thread-2" }),
    ],
    currentThread: createThread({ id: "thread-1" }),
    messages: [createMessage("m-1")],
    unreadCount: 0,
    userRole: "patient" as const,
    userId: "patient-1",
    includeArchived: overrides.includeArchived ?? false,
  };
}

function createThread(
  overrides: Partial<{
    id: string;
  }> = {},
) {
  return {
    id: overrides.id ?? "thread-1",
    patientId: "patient-1",
    caregiverId: "caregiver-1",
    relationshipId: "relationship-1",
    lastMessageAt: new Date("2026-03-08T12:00:00Z"),
    lastMessagePreview: "Preview",
    unreadCountPatient: 0,
    unreadCountCaregiver: 1,
    archivedByPatient: false,
    archivedByCaregiver: false,
    createdAt: new Date("2026-03-08T12:00:00Z"),
    updatedAt: new Date("2026-03-08T12:00:00Z"),
    patient: {
      id: "patient-1",
      name: "Patient",
      email: "patient@example.com",
      image: null,
    },
    caregiver: {
      id: "caregiver-1",
      name: "Caregiver",
      email: "caregiver@example.com",
      image: null,
    },
  };
}

function createMessage(id: string) {
  return {
    id,
    threadId: "thread-1",
    senderId: "patient-1",
    senderRole: "patient" as const,
    content: `message ${id}`,
    contentType: "text/markdown",
    readByPatient: true,
    readByCaregiver: false,
    readByPatientAt: new Date("2026-03-08T12:00:00Z"),
    readByCaregiverAt: null,
    editedAt: null,
    deletedAt: null,
    metadata: null,
    createdAt: new Date("2026-03-08T12:00:00Z"),
    updatedAt: new Date("2026-03-08T12:00:00Z"),
  };
}
