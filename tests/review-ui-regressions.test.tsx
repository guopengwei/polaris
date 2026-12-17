import {
  act,
  cleanup,
  fireEvent,
  renderHook,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MessageActionsMenu } from "~/components/messaging/message-actions-menu";
import { ConversationView } from "~/components/messaging/redesign/conversation-view";
import { MessageBubble } from "~/components/messaging/redesign/message-bubble";
import { TodoItem } from "~/components/todos/todo-item";
import { MarkdownRenderer } from "~/components/ui/markdown-renderer";
import type { SelectTodo } from "~/lib/database/schema";
import { useTargetedPolling } from "~/lib/hooks/use-targeted-polling";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { Message } from "~/lib/services/messaging.server";
import { render } from "./utils/render";

const state = vi.hoisted(() => ({
  state: "idle",
  data: undefined as unknown,
  formData: undefined as FormData | undefined,
  submit: vi.fn(),
  success: vi.fn(),
}));
vi.mock("react-router", () => ({ useFetcher: () => state }));
vi.mock("sonner", () => ({ toast: { success: state.success } }));
beforeEach(() => {
  state.state = "idle";
  state.data = undefined;
  state.formData = undefined;
  state.submit.mockReset().mockResolvedValue(undefined);
  state.success.mockReset();
  Object.defineProperty(document, "hidden", {
    configurable: true,
    value: false,
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("retains task text, inline formatting, and nested tasks", () => {
  render(
    <MarkdownRenderer>
      {
        "- [ ] Take **medication**\n  - [x] Call clinician\n- [x] Arrange follow-up"
      }
    </MarkdownRenderer>,
  );
  expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  expect(screen.getByText("medication").tagName).toBe("STRONG");
  expect(screen.getByText("Call clinician")).toBeTruthy();
  expect(screen.getByText("Arrange follow-up")).toBeTruthy();
});
it.each(["url", "disabled"])(
  "ignores late responses after polling %s changes",
  async (mode) => {
    const resolves: ((response: Response) => void)[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>((resolve) => resolves.push(resolve))),
    );
    const onData = vi.fn();
    const { rerender } = renderHook(
      ({ url, isEnabled }) => useTargetedPolling({ url, isEnabled, onData }),
      { initialProps: { url: "/a", isEnabled: true } },
    );
    rerender({
      url: mode === "url" ? "/b" : "/a",
      isEnabled: mode !== "disabled",
    });
    await act(async () => resolves[0]?.(Response.json({ resource: "a" })));
    expect(onData).not.toHaveBeenCalled();
    if (mode === "url") {
      await act(async () => resolves[1]?.(Response.json({ resource: "b" })));
      expect(onData).toHaveBeenCalledWith({ resource: "b" });
    }
  },
);
it("reconciles task completion with pending input and server props", () => {
  const todo = {
    id: "todo",
    title: "Arrange follow-up",
    column: "todo",
    completed: false,
    priority: "normal",
    category: "appointment",
    notes: null,
    dueDate: null,
  } as SelectTodo;
  const { rerender } = render(<TodoItem todo={todo} />);
  fireEvent.click(screen.getByRole("checkbox"));
  expect(state.submit).toHaveBeenCalledWith(
    expect.objectContaining({ completed: "true" }),
    expect.anything(),
  );
  state.state = "submitting";
  state.formData = new FormData();
  state.formData.set("completed", "true");
  rerender(<TodoItem todo={todo} />);
  expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe(
    "true",
  );
  state.state = "idle";
  state.data = { status: "error" };
  rerender(<TodoItem todo={todo} />);
  expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe(
    "false",
  );
  expect(screen.getByRole("alert")).toBeTruthy();
  state.data = undefined;
  rerender(<TodoItem todo={{ ...todo, completed: true, column: "done" }} />);
  expect(screen.getByRole("checkbox").getAttribute("aria-checked")).toBe(
    "true",
  );
});
it("exposes localized message controls to keyboard users with real menu primitives", async () => {
  const user = userEvent.setup();
  const message = {
    id: "m",
    threadId: "t",
    senderId: "p",
    senderRole: "patient",
    content: "Hello",
    contentType: "text/markdown",
    createdAt: new Date(),
    updatedAt: new Date(),
    readByPatient: true,
    readByCaregiver: false,
  } as Message;
  render(<MessageBubble message={message} isOwn userRole="patient" />, {
    language: "es",
  });
  const copy = getMergedDictionary("es");
  const button = screen.getByRole("button", { name: copy.common.actions.more });
  await user.tab();
  expect(document.activeElement).toBe(button);
  expect(button.parentElement?.className).toContain("focus-within:opacity-100");
  await user.keyboard("{Enter}");
  expect(
    screen.getByRole("menuitem", {
      name: copy.dashboard.messages.actions.copy,
    }),
  ).toBeTruthy();
});
it("keeps failed deletion open and toasts only after confirmed success", async () => {
  const user = userEvent.setup();
  const ui = () => (
    <MessageActionsMenu messageId="m" content="Hello" isOwn>
      <button type="button">Message actions</button>
    </MessageActionsMenu>
  );
  const { rerender } = render(ui());
  await user.click(screen.getByRole("button", { name: "Message actions" }));
  const copy = getMergedDictionary("en").dashboard.messages;
  await user.click(screen.getByRole("menuitem", { name: copy.actions.delete }));
  await user.click(
    within(screen.getByRole("alertdialog")).getByRole("button", {
      name: copy.actions.delete,
    }),
  );
  expect(state.success).not.toHaveBeenCalled();
  state.state = "submitting";
  rerender(ui());
  state.state = "idle";
  state.data = { error: "Deletion failed" };
  rerender(ui());
  expect(screen.getByRole("alert").textContent).toBe("Deletion failed");
  expect(state.success).not.toHaveBeenCalled();
  await user.click(
    within(screen.getByRole("alertdialog")).getByRole("button", {
      name: copy.actions.delete,
    }),
  );
  state.state = "submitting";
  rerender(ui());
  state.state = "loading";
  state.data = { success: true };
  rerender(ui());
  expect(state.success).toHaveBeenCalledWith(copy.toasts.deleted);
});

it("archives through the API and omits unsupported actions", async () => {
  const user = userEvent.setup();
  const thread = {
    id: "t",
    archivedByPatient: false,
    archivedByCaregiver: false,
    patient: { id: "p", name: "Patient", email: "p@example.test", image: null },
    caregiver: {
      id: "c",
      name: "Caregiver",
      email: "c@example.test",
      image: null,
    },
  } as never;
  render(
    <ConversationView
      thread={thread}
      messages={[]}
      userRole="patient"
      userId="p"
      unreadCount={0}
      fetcher={state as never}
    />,
  );
  const copy = getMergedDictionary("en");
  await user.click(
    screen.getByRole("button", { name: copy.common.actions.more }),
  );
  expect(
    screen.queryByRole("menuitem", {
      name: copy.dashboard.messages.dropdown.viewProfile,
    }),
  ).toBeNull();
  expect(
    screen.queryByRole("menuitem", {
      name: copy.dashboard.messages.dropdown.blockUser,
    }),
  ).toBeNull();
  await user.click(
    screen.getByRole("menuitem", {
      name: copy.dashboard.messages.dropdown.archiveThread,
    }),
  );
  expect(state.submit).toHaveBeenCalledWith(
    { action: "archive", threadId: "t", archived: "true" },
    { method: "post", action: "/api/messages" },
  );
});
