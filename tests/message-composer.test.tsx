import type React from "react";
import type { ReactTestInstance, ReactTestRenderer } from "react-test-renderer";
import { act, create } from "react-test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: {
      status: { loadingIndicator: "Loading" },
    },
    dashboard: {
      messages: {
        pageTitle: "Messages",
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

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

import { ConversationSidebar } from "~/components/messaging/redesign/conversation-sidebar";
import { MessageBubble } from "~/components/messaging/redesign/message-bubble";
import { MessageComposer } from "~/components/messaging/redesign/message-composer";

describe("messaging composer and touch targets", () => {
  let textareaMock: {
    focus: ReturnType<typeof vi.fn>;
    scrollHeight: number;
    style: { height: string };
  };

  beforeEach(() => {
    textareaMock = {
      focus: vi.fn(),
      scrollHeight: 120,
      style: { height: "" },
    };
  });

  it("does not clear the draft until the send succeeds", () => {
    const submit = vi.fn();
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(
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
        {
          createNodeMock: (element) => {
            if (element.type === "textarea") {
              return textareaMock;
            }
            return {};
          },
        },
      );
    });

    act(() => {
      findTextarea(renderer.root).props.onChange({
        target: { value: "hello" },
      });
    });

    act(() => {
      findForm(renderer.root).props.onSubmit({ preventDefault() {} });
    });

    expect(submit).toHaveBeenCalledTimes(1);
    expect(findTextarea(renderer.root).props.value).toBe("hello");

    act(() => {
      renderer.update(
        <MessageComposer
          threadId="thread-1"
          fetcher={
            {
              state: "idle",
              data: { status: "success" },
              submit,
            } as never
          }
        />,
      );
    });

    expect(findTextarea(renderer.root).props.value).toBe("");
  });

  it("recomputes textarea height as the draft changes", () => {
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(
        <MessageComposer
          threadId="thread-1"
          fetcher={{ state: "idle", data: undefined, submit: vi.fn() } as never}
        />,
        {
          createNodeMock: (element) => {
            if (element.type === "textarea") {
              return textareaMock;
            }
            return {};
          },
        },
      );
    });

    textareaMock.scrollHeight = 148;

    act(() => {
      findTextarea(renderer.root).props.onChange({
        target: { value: "line 1\nline 2\nline 3" },
      });
    });

    expect(textareaMock.style.height).toBe("148px");
  });

  it("uses accessible touch target sizes for messaging controls", () => {
    let sidebarRenderer!: ReactTestRenderer;
    act(() => {
      sidebarRenderer = create(
        <ConversationSidebar
          threads={[]}
          userRole="patient"
          showArchived={false}
          onToggleArchived={() => {}}
          onSelectThread={() => {}}
        />,
      );
    });

    const sidebarInput = sidebarRenderer.root.findByType("input");
    expect(sidebarInput.props.className).toContain("h-11");

    let bubbleRenderer!: ReactTestRenderer;
    act(() => {
      bubbleRenderer = create(
        <MessageBubble
          message={createMessage()}
          isOwn={true}
          userRole="patient"
        />,
      );
    });

    const actionButton = bubbleRenderer.root.findAllByType("button")[0];
    expect(actionButton?.props.className).toContain("h-11");
    expect(actionButton?.props.className).toContain("w-11");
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

function findTextarea(root: ReactTestInstance) {
  return root.findByType("textarea");
}

function findForm(root: ReactTestInstance) {
  return root.findByType("form");
}
