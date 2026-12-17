import { fireEvent, render, waitFor } from "@testing-library/react";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: {
      actions: { more: "More", back: "Back" },
      status: { loadingIndicator: "Loading" },
    },
    dashboard: {
      messages: {
        pageTitle: "Messages",
        statusLabels: { sending: "Sending", sent: "Sent", read: "Read" },
        toasts: {
          sent: "Sent",
          sentLive: "Sent message",
          sendFailed: "Failed",
        },
        search: {
          placeholder: "Search",
          noMatches: "No matches",
          noConversations: "No conversations",
        },
        tabs: {
          all: "All",
          archived: "Archived",
        },
        composer: {
          attachFile: "Attach file",
          attachFileComingSoon: "Coming soon",
        },
        input: {
          label: "Message",
          placeholder: "Write a message",
          sendAria: "Send message",
          shortcutHint: "Cmd+Enter to send",
        },
      },
    },
  }),
}));

vi.mock("~/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  TooltipContent: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));

vi.mock("~/components/ui/tabs", () => ({
  Tabs: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TabsList: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  TabsTrigger: ({ children }: { children: React.ReactNode }) => (
    <button type="button">{children}</button>
  ),
}));

vi.mock("~/components/ui/scroll-area", () => ({
  ScrollArea: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("~/components/ui/separator", () => ({
  Separator: () => <hr />,
}));

vi.mock("~/components/messaging/redesign/conversation-item", () => ({
  ConversationItem: () => <div>Conversation</div>,
}));

vi.mock("~/components/ui/markdown", () => ({
  Markdown: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("~/components/messaging/message-actions-menu", () => ({
  MessageActionsMenu: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("~/hooks/use-relative-time", () => ({
  useRelativeTimeFormatter: () => () => "moments ago",
}));

import { ConversationSidebar } from "~/components/messaging/redesign/conversation-sidebar";
import { MessageBubble } from "~/components/messaging/redesign/message-bubble";
import { MessageComposer } from "~/components/messaging/redesign/message-composer";

describe("messaging composer and touch targets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reuses a rejected operation for an unchanged draft", async () => {
    const submit = vi.fn();
    const view = (data: unknown = undefined) => (
      <MessageComposer
        threadId="thread-1"
        fetcher={{ state: "idle", data, submit } as never}
      />
    );
    const { getByLabelText, getByRole, rerender } = render(view());
    fireEvent.change(getByLabelText("Message"), {
      target: { value: "Retry this message" },
    });
    fireEvent.click(getByRole("button", { name: "Send message" }));
    const operationId = submit.mock.calls[0]?.[0].get("operationId");
    rerender(view({ status: "error", threadId: "thread-1", operationId }));
    fireEvent.click(getByRole("button", { name: "Send message" }));
    expect(submit).toHaveBeenCalledTimes(2);
    expect(submit.mock.calls[1]?.[0].get("operationId")).toBe(operationId);
  });

  it("does not clear the draft until the send succeeds", async () => {
    const submit = vi.fn();
    const { getByLabelText, getByRole, rerender } = render(
      <MessageComposer
        threadId="thread-1"
        fetcher={
          {
            state: "idle",
            data: undefined,
            submit,
          } as never
        }
      />,
    );

    const textarea = getByLabelText("Message") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "hello" } });
    fireEvent.click(getByRole("button", { name: "Send message" }));

    expect(submit).toHaveBeenCalledTimes(1);
    expect(textarea.value).toBe("hello");

    const operationId = submit.mock.calls[0]?.[0].get("operationId");
    expect(operationId).toBeTruthy();
    for (const stale of [
      { threadId: "other", operationId },
      { threadId: "thread-1", operationId: "other" },
    ]) {
      rerender(
        <MessageComposer
          threadId="thread-1"
          fetcher={
            {
              state: "idle",
              data: { status: "success", ...stale, messageId: "msg" },
              submit,
            } as never
          }
        />,
      );
      expect(textarea.value).toBe("hello");
    }
    rerender(
      <MessageComposer
        threadId="thread-1"
        fetcher={
          {
            state: "idle",
            data: {
              status: "success",
              threadId: "thread-1",
              operationId,
              messageId: "msg",
            },
            submit,
          } as never
        }
      />,
    );

    await waitFor(() =>
      expect((getByLabelText("Message") as HTMLTextAreaElement).value).toBe(""),
    );
  });

  it("recomputes textarea height as the draft changes", () => {
    const { getByLabelText } = render(
      <MessageComposer
        threadId="thread-1"
        fetcher={{ state: "idle", data: undefined, submit: vi.fn() } as never}
      />,
    );

    const textarea = getByLabelText("Message") as HTMLTextAreaElement;
    setTextareaScrollHeight(textarea, 148);
    fireEvent.change(textarea, {
      target: { value: "line 1\nline 2\nline 3" },
    });

    expect(textarea.style.height).toBe("148px");
  });

  it("uses accessible touch target sizes for messaging controls", () => {
    const sidebar = render(
      <ConversationSidebar
        threads={[]}
        userRole="patient"
        showArchived={false}
        onToggleArchived={() => {}}
        onSelectThread={() => {}}
      />,
    );

    const sidebarInput = sidebar.getByPlaceholderText("Search");
    expect(sidebarInput.className).toContain("h-11");

    sidebar.unmount();

    const bubble = render(
      <MessageBubble
        message={createMessage()}
        isOwn={true}
        userRole="patient"
      />,
    );

    const actionButton = bubble.container.querySelector("button");
    expect(actionButton?.className).toContain("h-11");
    expect(actionButton?.className).toContain("w-11");
  });
});

function createMessage() {
  const createdAt = new Date("2026-03-08T12:00:00Z");
  return {
    id: "message-1",
    threadId: "thread-1",
    senderId: "patient-1",
    senderRole: "patient" as const,
    content: "hello",
    contentType: "text/markdown",
    readByPatient: true,
    readByCaregiver: false,
    readByPatientAt: createdAt,
    readByCaregiverAt: null,
    editedAt: null,
    deletedAt: null,
    metadata: null,
    createdAt,
    updatedAt: createdAt,
  };
}

function setTextareaScrollHeight(
  element: HTMLTextAreaElement,
  scrollHeight: number,
) {
  Object.defineProperty(element, "scrollHeight", {
    configurable: true,
    value: scrollHeight,
  });
}
