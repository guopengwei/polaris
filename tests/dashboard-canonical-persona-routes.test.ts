import type { LoaderFunctionArgs } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireUser = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/env.server", () => ({
  env: { APP_BASE_URL: "https://polaris.test" },
}));

async function expectRedirect(
  loader: (args: LoaderFunctionArgs) => unknown,
  from: string,
  to: string,
) {
  await expect(
    loader({ request: new Request(from), params: {}, context: {} } as never),
  ).rejects.toMatchObject({
    status: 302,
    headers: expect.objectContaining({}),
  });

  try {
    await loader({
      request: new Request(from),
      params: {},
      context: {},
    } as never);
  } catch (error) {
    expect((error as Response).headers.get("location")).toBe(to);
  }
}

describe("persona-specific dashboard aliases", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("sends caregivers to aggregate support routes with queries intact", async () => {
    mockRequireUser.mockResolvedValue({
      user: { id: "caregiver-1", role: "caregiver_support" },
    });
    const [{ loader: messageLoader }, { loader: taskLoader }] =
      await Promise.all([
        import("~/routes/dashboard/messages"),
        import("~/routes/dashboard/tasks"),
      ]);

    await expectRedirect(
      messageLoader,
      "https://polaris.test/dashboard/messages?threadId=thread-1",
      "/dashboard/support/messages?threadId=thread-1",
    );
    await expectRedirect(
      taskLoader,
      "https://polaris.test/dashboard/tasks?status=open",
      "/dashboard/support/tasks?status=open",
    );
  });

  it("sends patients away from caregiver aggregate aliases", async () => {
    mockRequireUser.mockResolvedValue({
      user: { id: "patient-1", role: "patient" },
    });
    const [{ loader: messageLoader }, { loader: taskLoader }] =
      await Promise.all([
        import("~/routes/dashboard/messages"),
        import("~/routes/dashboard/tasks"),
      ]);

    await expectRedirect(
      messageLoader,
      "https://polaris.test/dashboard/support/messages?threadId=thread-1",
      "/dashboard/messages?threadId=thread-1",
    );
    await expectRedirect(
      taskLoader,
      "https://polaris.test/dashboard/support/tasks?status=open",
      "/dashboard/tasks?status=open",
    );
  });
});
