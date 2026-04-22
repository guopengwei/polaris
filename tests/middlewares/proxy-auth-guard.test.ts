import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetSession = vi.fn();

vi.mock("~/lib/auth/auth.server", () => ({
  serverAuth: {
    api: {
      getSession: mockGetSession,
    },
  },
}));

vi.mock("~/lib/env.server", () => ({
  env: {
    SESSION_FRESH_AGE_SECONDS: 0,
  },
}));

describe("requireUser proxy guard", () => {
  beforeEach(() => {
    mockGetSession.mockReset();
  });

  it("rejects authenticated proxy users", async () => {
    mockGetSession.mockResolvedValue({
      user: {
        id: "proxy-user",
        role: "patient",
        isProxy: true,
      },
      session: {
        id: "session-1",
      },
    });

    const { requireUser } = await import("~/middlewares/auth-guard");

    try {
      await requireUser(new Headers({ accept: "application/json" }));
      throw new Error("Expected requireUser to throw");
    } catch (error) {
      expect(error).toMatchObject({
        type: "DataWithResponseInit",
        data: {
          errorCode: "proxy_authentication_forbidden",
        },
        init: {
          status: 403,
        },
      });
    }
  });

  it("allows non-proxy authenticated users", async () => {
    const expectedSession = {
      user: {
        id: "patient-user",
        role: "patient",
        isProxy: false,
      },
      session: {
        id: "session-2",
      },
    };

    mockGetSession.mockResolvedValue(expectedSession);

    const { requireUser } = await import("~/middlewares/auth-guard");
    const session = await requireUser(
      new Headers({ accept: "application/json" }),
    );

    expect(session).toEqual(expectedSession);
  });
});
