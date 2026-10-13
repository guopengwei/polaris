import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { ConversationView } from "~/components/messaging/redesign/conversation-view";
import type { Message } from "~/lib/services/messaging.server";
import { render } from "./utils/render";

vi.mock("react-router", () => ({
  useFetcher: () => ({ state: "idle", data: undefined }),
}));
vi.mock("~/components/messaging/redesign/message-list", () => ({
  MessageList: ({
    messages,
    onLoadMore,
  }: {
    messages: Message[];
    onLoadMore: () => void;
  }) => (
    <div>
      <button type="button" onClick={onLoadMore}>
        Older
      </button>
      {messages.map((m) => (
        <div key={m.id} data-testid={m.id}>
          {m.content}
        </div>
      ))}
    </div>
  ),
}));
afterEach(() => vi.unstubAllGlobals());
it("keeps an evicted newest-page row and refreshes deleted history without duplicates", async () => {
  const user = userEvent.setup();
  const thread = {
    id: "t",
    patient: { name: "Patient", email: "p@example.test" },
    caregiver: { name: "Caregiver", email: "c@example.test" },
  } as never;
  const row = (index: number) =>
    ({
      id: `m-${index}`,
      threadId: "t",
      senderId: "p",
      senderRole: "patient",
      content: `Message ${index}`,
      createdAt: new Date(1_700_000_000_000 + index * 1000),
      updatedAt: new Date(),
      readByPatient: true,
      readByCaregiver: false,
      readByPatientAt: null,
      readByCaregiverAt: null,
      editedAt: null,
      deletedAt: null,
      contentType: "text/markdown",
      metadata: null,
    }) satisfies Message;
  const rows = (first: number, last: number) =>
    Array.from({ length: last - first + 1 }, (_, i) => row(first + i));
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const query = new URL(url, "https://test.invalid").searchParams;
      if (query.has("beforeId"))
        return Response.json({ messages: rows(75, 124) });
      const ids = query.get("messageIds")?.split(",") ?? [];
      return Response.json({
        messages: ids
          .filter((id) => id !== "m-100")
          .map((id) => row(Number(id.slice(2)))),
      });
    }),
  );
  const view = (messages: Message[]) => (
    <ConversationView
      thread={thread}
      messages={messages}
      userRole="patient"
      userId="p"
      unreadCount={0}
      fetcher={{} as never}
      canWrite={false}
    />
  );
  const { rerender } = render(view(rows(125, 224)));
  await user.click(screen.getByRole("button", { name: "Older" }));
  await waitFor(() => expect(screen.getByTestId("m-75")).toBeTruthy());
  expect(screen.getByTestId("m-100")).toBeTruthy();
  rerender(view(rows(126, 225)));
  await waitFor(() => expect(screen.queryByTestId("m-100")).toBeNull());
  expect(screen.getAllByTestId("m-125")).toHaveLength(1);
  expect(screen.getAllByTestId("m-126")).toHaveLength(1);
  expect(screen.getByTestId("m-225")).toBeTruthy();
});
