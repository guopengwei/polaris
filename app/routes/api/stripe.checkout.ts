import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { env } from "~/lib/env.server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { getCreditBalance } from "~/lib/services/credits.server";
import {
  createCheckoutSession,
  isStripeConfigured,
} from "~/lib/services/stripe.server";
import { requireUser } from "~/middlewares/auth-guard";

/**
 * Stripe Checkout API
 *
 * POST /api/stripe/checkout - Create a Stripe Checkout Session
 * GET /api/stripe/checkout - Get current credit balance and pricing info
 */

/**
 * Create a Stripe Checkout Session for purchasing credits
 *
 * POST body: { credits: number }
 * Returns: { sessionId: string, url: string }
 */
export async function action({ request }: ActionFunctionArgs) {
  const { user } = await requireUser(request.headers);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const apiErrors = uiCopy.dashboard.billing.apiErrors;

  // Check if Stripe is configured
  if (!isStripeConfigured()) {
    return data({ error: apiErrors.paymentNotConfigured }, { status: 503 });
  }

  // Parse request body
  let body: { credits?: number };
  try {
    body = await request.json();
  } catch {
    return data({ error: apiErrors.invalidJsonBody }, { status: 400 });
  }

  const { credits } = body;

  // Validate credits
  if (
    typeof credits !== "number" ||
    !Number.isInteger(credits) ||
    credits < CREDITS_PER_ANALYSIS
  ) {
    return data(
      {
        error: formatTranslation(apiErrors.invalidCreditsTemplate, {
          minCredits: CREDITS_PER_ANALYSIS,
        }),
      },
      { status: 400 },
    );
  }

  // Get the base URL for success/cancel redirects
  const url = new URL(request.url);
  const baseUrl = `${url.protocol}//${url.host}`;

  try {
    const { sessionId, url: checkoutUrl } = await createCheckoutSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      credits,
      successUrl: `${baseUrl}/dashboard/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${baseUrl}/dashboard/billing?canceled=true`,
    });

    return data({ sessionId, url: checkoutUrl });
  } catch (error) {
    console.error("Failed to create checkout session:", error);
    const message =
      error instanceof Error ? error.message : apiErrors.checkoutFailed;
    return data({ error: message }, { status: 500 });
  }
}

/**
 * Get current credit balance and pricing info
 */
export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = await requireUser(request.headers);

  const balance = await getCreditBalance(user.id);

  return data({
    userId: user.id,
    balance: balance.balance,
    reservedBalance: balance.reservedBalance,
    freeTrialRemaining: balance.freeTrialRemaining,
    lifetimePurchased: balance.lifetimePurchased,
    lifetimeUsed: balance.lifetimeUsed,
    pricing: {
      creditPriceCents: env.CREDIT_PRICE_CENTS,
      currency: "usd",
      freeTrialCredits: env.FREE_TRIAL_CREDITS,
    },
    stripeConfigured: isStripeConfigured(),
  });
}
