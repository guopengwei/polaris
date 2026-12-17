import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireCapability = vi.fn();
const mockGetUserThreads = vi.fn();
const mockGetThreadMessages = vi.fn();
const mockMarkMessagesAsRead = vi.fn();
const mockMessagesAction = vi.fn();

vi.mock("~/lib/services/patient-workspace-access-request.server", () => ({
  requirePatientWorkspaceCapability: mockRequireCapability,
}));

vi.mock("~/lib/services/messaging.server", () => ({
  getUserThreads: mockGetUserThreads,
  getThreadMessages: mockGetThreadMessages,
  markMessagesAsRead: mockMarkMessagesAsRead,
}));

vi.mock("~/routes/dashboard/messages", () => ({
  default: () => null,
  action: mockMessagesAction,
}));

describe("patient-scoped caregiver messages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetThreadMessages.mockResolvedValue([{ id: "message-1" }]);
    mockMarkMessagesAsRead.mockResolvedValue(1);
  });

  it("keeps only the selected patient thread inside the workspace", async () => {
    mockRequireCapability.mockResolvedValue({
      actor: { id: "caregiver-1", role: "caregiver_support" },
      capabilities: { "message.write": true },
    });
    mockGetUserThreads.mockResolvedValue([
      createThread("thread-1", "patient-1"),
      createThread("thread-2", "patient-2"),
    ]);
    const { loader } = await import(
      "~/routes/dashboard/support.patients.$patientId/messages"
    );

    const result = (await loader({
      request: new Request(
        "https://polaris.test/dashboard/support/patients/patient-1/messages",
      ),
      params: { patientId: "patient-1" },
      context: {},
    } as never)) as { data: Record<string, unknown> };

    expect(result.data.threads).toEqual([
      expect.objectContaining({ id: "thread-1" }),
    ]);
    expect(result.data.currentThread).toEqual(
      expect.objectContaining({ id: "thread-1" }),
    );
    expect(result.data.canonicalRoute).toBe(
      "/dashboard/support/patients/patient-1/messages",
    );
    expect(mockMarkMessagesAsRead).toHaveBeenCalledOnce();
    expect(mockMarkMessagesAsRead).toHaveBeenCalledWith({
      threadId: "thread-1",
      userId: "caregiver-1",
      userRole: "caregiver",
      messageIds: ["message-1"],
    });
    expect(result.data.unreadCount).toBe(1);
    expect(result.data.currentThread).toMatchObject({
      unreadCountCaregiver: 0,
    });
  });

  it("does not mutate read state for View access", async () => {
    mockRequireCapability.mockResolvedValue({
      actor: { id: "caregiver-1", role: "caregiver_support" },
      capabilities: { "message.write": false },
    });
    mockGetUserThreads.mockResolvedValue([
      createThread("thread-1", "patient-1"),
    ]);
    const { loader } = await import(
      "~/routes/dashboard/support.patients.$patientId/messages"
    );

    const result = (await loader({
      request: new Request(
        "https://polaris.test/dashboard/support/patients/patient-1/messages",
      ),
      params: { patientId: "patient-1" },
      context: {},
    } as never)) as { data: Record<string, unknown> };

    expect(result.data.canWriteMessages).toBe(false);
    expect(mockMarkMessagesAsRead).not.toHaveBeenCalled();
  });

  it("requires message-write before delegating a mutation", async () => {
    mockRequireCapability.mockRejectedValue(
      new Response("Forbidden", { status: 403 }),
    );
    const { action } = await import(
      "~/routes/dashboard/support.patients.$patientId/messages"
    );

    await expect(
      action({
        request: new Request(
          "https://polaris.test/dashboard/support/patients/patient-1/messages",
          { method: "POST", body: new URLSearchParams({ action: "send" }) },
        ),
        params: { patientId: "patient-1" },
        context: {},
      } as never),
    ).rejects.toMatchObject({ status: 403 });
    expect(mockMessagesAction).not.toHaveBeenCalled();
  });
});

function createThread(id: string, patientId: string) {
  return {
    id,
    patientId,
    caregiverId: "caregiver-1",
    unreadCountCaregiver: 1,
  };
}
