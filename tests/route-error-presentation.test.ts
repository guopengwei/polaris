import { expect, it } from "vitest";
import { presentRouteError } from "~/lib/errors/route-error-presentation";
import { ar } from "~/lib/i18n/locales/ar";
import { rootFallbackCopy } from "~/lib/i18n/root-fallback-copy";

it.each([rootFallbackCopy, ar])(
  "classifies public statuses and localizes domain codes",
  (copy) => {
    const msg = copy.common.messages;
    for (const [status, title] of [
      [401, msg.unauthorized],
      [403, msg.forbidden],
      [404, copy.errors.boundary.notFoundTitle],
      [429, msg.tooManyRequests],
      [500, copy.errors.operationFailed],
    ] as const) {
      const view = presentRouteError(
        {
          response: {
            status,
            statusText: "",
            data: { errorCode: "internal_identifier" },
          },
        },
        copy,
        false,
      );
      expect(view.title).toBe(title);
      expect(view.detail).not.toContain("internal_identifier");
    }
    expect(
      presentRouteError(
        {
          response: {
            status: 400,
            statusText: "",
            data: { errorCode: "proxy_patient_id_required" },
          },
        },
        copy,
        false,
      ).rootDetail,
    ).toBe(msg.patientIdRequired);
  },
);
it("keeps diagnostics behind development mode", () => {
  const cause = new Error("private diagnostic");
  const prod = presentRouteError({ cause }, rootFallbackCopy, false);
  expect(JSON.stringify(prod)).not.toContain(cause.message);
  expect(presentRouteError({ cause }, rootFallbackCopy, true)).toMatchObject({
    detail: cause.message,
    stack: cause.stack,
  });
});

it("keeps the nested fallback generic for unknown server failures", () => {
  const view = presentRouteError(
    { response: { status: 503, statusText: "private reason", data: {} } },
    rootFallbackCopy,
    false,
  );
  expect(view.detail).toBe(rootFallbackCopy.errors.generic);
});
it("localizes a root rate-limit response", () => {
  const view = presentRouteError(
    { response: { status: 429, statusText: "", data: {} } },
    ar,
    false,
  );
  expect(view.rootDetail).toBe(ar.common.messages.tooManyRequests);
});
