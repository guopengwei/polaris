import { type ActionFunctionArgs, RouterContextProvider } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { PriorityBadge } from "~/components/guideline/utils";
import { recordSupportQueueEvent } from "~/lib/services/support-queue-analytics.server";
import { recordUxFeedback } from "~/lib/services/ux-analytics.server";
import { action as stripeWebhook } from "~/routes/api/stripe.webhook";

const stripe = vi.hoisted(() => ({
  isStripeConfigured: () => true,
  verifyWebhookSignature: vi.fn(),
  fulfillCheckoutSessionPurchase: vi.fn(),
  markCheckoutSessionExpired: vi.fn(),
}));
vi.mock("~/lib/services/stripe.server", () => stripe);
vi.mock("~/lib/i18n/context", async () => {
  const { en } = await import("~/lib/i18n/locales/en");
  return { useTranslations: () => en };
});
afterEach(() => vi.restoreAllMocks());
it("keeps known support analytics dimensions while excluding arbitrary client and header data", async () => {
  const info = vi.spyOn(console, "info").mockImplementation(() => {});
  const input = {
    actorId: "synthetic-patient",
    event: "filter_change",
    payload: { filter: "unread", note: "private finding" },
    referer: "https://fixture.test/?token=private-token",
    userAgent: "private browser",
  };
  await recordSupportQueueEvent(input);
  await recordSupportQueueEvent({
    ...input,
    event: "private finding",
    payload: { filter: "sensitive value" },
  });
  expect(info).toHaveBeenCalledTimes(2);
  expect(info.mock.calls[0]?.[1]).toMatchObject({
    scope: "support-queue-analytics",
    event: "filter_change",
    filter: "unread",
  });
  expect(info.mock.calls[1]?.[1]).toMatchObject({ event: "other" });
  expect(JSON.stringify(info.mock.calls)).not.toMatch(
    /private|sensitive|synthetic-patient/,
  );
});
it("retains UX feedback categories and a single local console transport", async () => {
  const info = vi.spyOn(console, "info").mockImplementation(() => {});
  await recordUxFeedback({
    page: "dashboard_guidelines",
    helpful: false,
    reason: "too_confusing",
  });
  expect(info).toHaveBeenCalledOnce();
  expect(info.mock.calls[0]?.[1]).toMatchObject({
    helpful: false,
    reason: "too_confusing",
  });
});
it("keeps Stripe session IDs and signature failures out of logs without changing webhook processing", async () => {
  const info = vi.spyOn(console, "info").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const session = {
    id: "cs_test_private-fixture",
    payment_intent: "pi_test",
    customer: "cus_private-fixture",
    mode: "payment",
    payment_status: "paid",
    amount_total: 500,
    currency: "usd",
  };
  stripe.verifyWebhookSignature.mockReturnValueOnce({
    type: "checkout.session.completed",
    data: { object: session },
  });
  const args = (): ActionFunctionArgs => ({
    url: new URL("https://fixture.test/webhook"),
    pattern: "/webhook",
    params: {},
    context: new RouterContextProvider(),
    request: new Request("https://fixture.test/webhook", {
      method: "POST",
      headers: { "stripe-signature": "private-signature" },
      body: "private-body",
    }),
  });
  expect((await stripeWebhook(args())).status).toBe(200);
  expect(stripe.fulfillCheckoutSessionPurchase).toHaveBeenCalledWith(session);
  stripe.verifyWebhookSignature.mockReturnValueOnce({
    type: "checkout.session.expired",
    data: { object: { id: session.id } },
  });
  expect((await stripeWebhook(args())).status).toBe(200);
  expect(stripe.markCheckoutSessionExpired).toHaveBeenCalledWith(session.id);
  stripe.verifyWebhookSignature.mockImplementationOnce(() => {
    throw new Error("private-token");
  });
  expect((await stripeWebhook(args())).status).toBe(400);
  expect(info).toHaveBeenCalledOnce();
  expect(error).toHaveBeenCalledOnce();
  expect(JSON.stringify([info.mock.calls, error.mock.calls])).not.toMatch(
    /private-|cs_test|pi_test/,
  );
});

it("preserves browser badge fallback without logging the supplied free text", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  PriorityBadge({ priority: "private-finding" as "critical" });
  expect(warn).toHaveBeenCalledOnce();
  expect(warn.mock.calls[0]?.[1]).toMatchObject({
    scope: "guideline.utils",
    badgeType: "priority",
  });
  expect(JSON.stringify(warn.mock.calls)).not.toContain("private-finding");
});
