import type { ReactTestRendererJSON } from "react-test-renderer";
import { act, create } from "react-test-renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/hooks/use-reduced-motion", () => ({
  useReducedMotion: () => false,
}));

vi.mock("~/components/messaging/message-date-separator", () => ({
  MessageDateSeparator: () => <div>Date</div>,
  isDifferentDay: () => false,
}));

vi.mock("~/components/messaging/new-messages-divider", () => ({
  NewMessagesDivider: () => <div>New</div>,
}));

vi.mock("~/components/messaging/redesign/message-bubble", () => ({
  MessageBubble: ({ message }: { message: { id: string } }) => (
    <div>{message.id}</div>
  ),
}));

(
  globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const scrollIntoView = vi.fn();

class MockIntersectionObserver {
  observe() {}
  disconnect() {}
}

globalThis.IntersectionObserver =
  MockIntersectionObserver as unknown as typeof IntersectionObserver;

import { MessageList } from "~/components/messaging/redesign/message-list";

describe("MessageList", () => {
  beforeEach(() => {
    scrollIntoView.mockReset();
  });

  it("scrolls on appended messages", () => {
    let renderer: ReturnType<typeof create> | undefined;
    act(() => {
      renderer = create(
        <MessageList
          messages={[createMessage("m1")]}
          userId="patient-1"
          userRole="patient"
          hasMore={false}
          isLoadingMore={false}
          onLoadMore={() => {}}
          unreadCount={0}
        />,
        {
          createNodeMock: createNodeMockFactory(scrollIntoView) as never,
        },
      );
    });

    scrollIntoView.mockClear();

    act(() => {
      renderer?.update(
        <MessageList
          messages={[createMessage("m1"), createMessage("m2")]}
          userId="patient-1"
          userRole="patient"
          hasMore={false}
          isLoadingMore={false}
          onLoadMore={() => {}}
          unreadCount={0}
        />,
      );
    });

    expect(scrollIntoView).toHaveBeenCalled();
  });

  it("does not scroll when older history is prepended", () => {
    let renderer: ReturnType<typeof create> | undefined;
    act(() => {
      renderer = create(
        <MessageList
          messages={[createMessage("m2"), createMessage("m3")]}
          userId="patient-1"
          userRole="patient"
          hasMore={false}
          isLoadingMore={false}
          onLoadMore={() => {}}
          unreadCount={0}
        />,
        {
          createNodeMock: createNodeMockFactory(scrollIntoView) as never,
        },
      );
    });

    scrollIntoView.mockClear();

    act(() => {
      renderer?.update(
        <MessageList
          messages={[
            createMessage("m1"),
            createMessage("m2"),
            createMessage("m3"),
          ]}
          userId="patient-1"
          userRole="patient"
          hasMore={false}
          isLoadingMore={false}
          onLoadMore={() => {}}
          unreadCount={0}
        />,
      );
    });

    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});

function createNodeMockFactory(scrollSpy: ReturnType<typeof vi.fn>) {
  return (element: { type: unknown; props: { className?: string } }) => {
    if (element.type === "div" && element.props.className === "h-px") {
      return { scrollIntoView: scrollSpy };
    }
    return {} as ReactTestRendererJSON;
  };
}

function createMessage(id: string) {
  const createdAt = new Date("2026-03-08T12:00:00Z");
  return {
    id,
    threadId: "thread-1",
    senderId: "patient-1",
    senderRole: "patient" as const,
    content: `message ${id}`,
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
