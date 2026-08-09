import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockFetcher = vi.hoisted(() => ({
  state: "idle",
  data: undefined as
    | { status?: "success" | "error"; error?: string }
    | undefined,
  submit: vi.fn(),
}));
const mockToast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock("react-router", () => ({
  useFetcher: () => mockFetcher,
}));

vi.mock("sonner", () => ({
  toast: mockToast,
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
  DropdownMenuItem: ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock("~/components/ui/alert-dialog", () => ({
  AlertDialog: ({
    children,
    open,
  }: {
    children: React.ReactNode;
    open: boolean;
  }) => (open ? <div>{children}</div> : null),
  AlertDialogAction: ({
    children,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button type="button" {...props}>
      {children}
    </button>
  ),
  AlertDialogCancel: ({ children }: { children: React.ReactNode }) => (
    <button type="button">{children}</button>
  ),
  AlertDialogContent: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AlertDialogDescription: ({ children }: { children: React.ReactNode }) => (
    <p>{children}</p>
  ),
  AlertDialogFooter: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AlertDialogHeader: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  AlertDialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2>{children}</h2>
  ),
}));

vi.mock("~/lib/i18n/context", () => ({
  useTranslations: () => ({
    common: { actions: { cancel: "Cancel" } },
    dashboard: {
      messages: {
        actions: {
          copy: "Copy",
          delete: "Delete",
          deleteConfirm: "Delete this message?",
        },
        apiErrors: {
          failedToDeleteMessage: "Could not delete message.",
        },
        toasts: {
          copied: "Copied",
          deleted: "Message deleted",
        },
      },
    },
  }),
}));

import { MessageActionsMenu } from "~/components/messaging/message-actions-menu";

function renderMenu() {
  return render(
    <MessageActionsMenu messageId="message-1" content="Hello" isOwn={true}>
      <button type="button">Actions</button>
    </MessageActionsMenu>,
  );
}

describe("MessageActionsMenu", () => {
  beforeEach(() => {
    mockFetcher.state = "idle";
    mockFetcher.data = undefined;
    mockFetcher.submit.mockReset();
    mockToast.success.mockReset();
    mockToast.error.mockReset();
  });

  it("waits for server confirmation before reporting deletion success", async () => {
    const view = renderMenu();
    const deleteAction = screen.getAllByRole("button", { name: "Delete" })[0];
    if (!deleteAction) throw new Error("Delete action was not rendered");
    fireEvent.click(deleteAction);

    const confirmDelete = screen
      .getAllByRole("button", { name: "Delete" })
      .at(-1);
    if (!confirmDelete) throw new Error("Delete confirmation was not rendered");
    fireEvent.click(confirmDelete);

    expect(mockFetcher.submit).toHaveBeenCalledWith(
      { action: "delete", messageId: "message-1" },
      { method: "post" },
    );
    expect(mockToast.success).not.toHaveBeenCalled();

    mockFetcher.data = { status: "success" };
    view.rerender(
      <MessageActionsMenu messageId="message-1" content="Hello" isOwn={true}>
        <button type="button">Actions</button>
      </MessageActionsMenu>,
    );

    await waitFor(() =>
      expect(mockToast.success).toHaveBeenCalledWith("Message deleted"),
    );
  });

  it("reports the server error instead of a success toast", async () => {
    const view = renderMenu();
    mockFetcher.data = { status: "error", error: "Deletion rejected" };
    view.rerender(
      <MessageActionsMenu messageId="message-1" content="Hello" isOwn={true}>
        <button type="button">Actions</button>
      </MessageActionsMenu>,
    );

    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Deletion rejected"),
    );
    expect(mockToast.success).not.toHaveBeenCalled();
  });
});
