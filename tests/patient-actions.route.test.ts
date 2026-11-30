import { data } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";

vi.mock("~/middlewares/auth-guard", () => ({ requireUser: vi.fn() }));
vi.mock("~/lib/services/patient-action-queries.server", () => ({
  getPatientActions: vi.fn(),
  getPatientActionDetails: vi.fn(),
}));
vi.mock("~/lib/services/patient-action-resolution.server", () => ({
  resolvePatientAction: vi.fn(),
}));
vi.mock("~/lib/services/patient-action-recovery.server", () => ({
  retryPatientAction: vi.fn(),
}));
vi.mock("~/lib/services/patient-action-guidance.server", () => ({
  explainPatientAction: vi.fn(),
}));
vi.mock("~/lib/i18n/server", () => ({ resolveRequestLanguage: vi.fn() }));

import { requireUser } from "~/middlewares/auth-guard";
import { action } from "~/routes/api/patient-actions";

beforeEach(() => {
  vi.mocked(requireUser).mockRejectedValue(
    new Response(null, { status: 302, headers: { Location: "/auth/sign-in" } }),
  );
});
it.each([
  [
    "https://polaris.example/dashboard/managed-patients/patient/needs-attention?attention=document%3Arecord",
    "/dashboard/managed-patients/patient/needs-attention?attention=document%3Arecord",
  ],
  ["https://other.example/dashboard/needs-attention", null],
  ["https://polaris.example/settings/account", null],
  ["invalid", null],
])(
  "preserves only a same-origin patient workspace after expired form submission (%s)",
  async (referer, destination) => {
    const request = new Request(
      "https://polaris.example/api/patients/patient/actions.data",
      { method: "POST", headers: { Referer: referer } },
    );
    try {
      await action({ request, params: { patientId: "patient" } } as Parameters<
        typeof action
      >[0]);
      throw new Error("expected_redirect");
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      const location = (error as Response).headers.get("Location");
      expect(location?.startsWith("/auth/sign-in")).toBe(true);
      expect(
        new URL(location ?? "", request.url).searchParams.get("redirectTo"),
      ).toBe(destination);
    }
  },
);

it.each([
  new Response(null, { status: 401 }),
  data({ errorCode: "unauthorized" }, { status: 401 }),
])(
  "restores the workspace when a normalized JSON action returns 401",
  async (error) => {
    vi.mocked(requireUser).mockRejectedValue(error);
    const destination = "/dashboard/needs-attention?attention=review%3Atask";
    const request = new Request(
      "https://polaris.example/api/patients/patient/actions",
      {
        method: "POST",
        headers: {
          Referer: `https://polaris.example${destination}`,
          "Content-Type": "application/json",
        },
      },
    );
    try {
      await action({ request, params: { patientId: "patient" } } as Parameters<
        typeof action
      >[0]);
      throw new Error("expected_redirect");
    } catch (caught) {
      expect(caught).toBeInstanceOf(Response);
      const location = (caught as Response).headers.get("Location");
      expect(
        new URL(location ?? "", request.url).searchParams.get("redirectTo"),
      ).toBe(destination);
    }
  },
);

it.each([
  ["/dashboard/needs-attention?attention=review%3Atask", true],
  ["//other.example/dashboard/needs-attention", false],
  ["/settings/account", false],
])(
  "uses a safe explicit return destination when Referrer-Policy omits Referer (%s)",
  async (destination, allowed) => {
    const expired = data({ errorCode: "unauthorized" }, { status: 401 });
    vi.mocked(requireUser).mockRejectedValue(expired);
    const request = new Request(
      `https://polaris.example/api/patients/patient/actions?returnTo=${encodeURIComponent(destination)}`,
      { method: "POST" },
    );
    try {
      await action({ request, params: { patientId: "patient" } } as Parameters<
        typeof action
      >[0]);
      throw new Error("expected_expired_session");
    } catch (caught) {
      if (!allowed) expect(caught).toBe(expired);
      else {
        expect(caught).toBeInstanceOf(Response);
        const location = (caught as Response).headers.get("Location");
        expect(
          new URL(location ?? "", request.url).searchParams.get("redirectTo"),
        ).toBe(destination);
      }
    }
  },
);
