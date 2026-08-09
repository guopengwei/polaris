import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/hooks/use-reduced-motion", () => ({
  useReducedMotion: () => false,
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: {
      actions: { reloadPage: "Retry" },
      status: { loading: "Loading" },
    },
  }),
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

const scrollIntoView = vi.fn();
const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;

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
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });
  });

  afterAll(() => {
    if (originalScrollIntoView) {
      Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
        configurable: true,
        value: originalScrollIntoView,
      });
      return;
    }

    Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  });

  it("scrolls on appended messages", () => {
    const { rerender } = render(
      <MessageList
        messages={[createMessage("m1")]}
        userId="patient-1"
        userRole="patient"
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={() => {}}
        unreadCount={0}
      />,
    );

    scrollIntoView.mockClear();

    rerender(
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

    expect(scrollIntoView).toHaveBeenCalled();
  });

  it("does not auto-scroll appended messages while the reader is scrolled up", () => {
    const { container, rerender } = render(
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

    const scrollContainer = container.firstElementChild as HTMLDivElement;
    Object.defineProperties(scrollContainer, {
      clientHeight: { configurable: true, value: 300 },
      scrollHeight: { configurable: true, value: 1_000 },
      scrollTop: { configurable: true, writable: true, value: 100 },
    });
    fireEvent.scroll(scrollContainer);
    scrollIntoView.mockClear();

    rerender(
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

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("does not scroll when older history is prepended", () => {
    const { rerender } = render(
      <MessageList
        messages={[createMessage("m2"), createMessage("m3")]}
        userId="patient-1"
        userRole="patient"
        hasMore={false}
        isLoadingMore={false}
        onLoadMore={() => {}}
        unreadCount={0}
      />,
    );

    scrollIntoView.mockClear();

    rerender(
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

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("announces pagination failures and offers a retry", () => {
    const onLoadMore = vi.fn();
    render(
      <MessageList
        messages={[createMessage("m1")]}
        userId="patient-1"
        userRole="patient"
        hasMore={true}
        isLoadingMore={false}
        onLoadMore={onLoadMore}
        unreadCount={0}
        loadError="Could not load earlier messages."
      />,
    );

    expect(screen.getByRole("alert").textContent).toContain(
      "Could not load earlier messages.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});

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
