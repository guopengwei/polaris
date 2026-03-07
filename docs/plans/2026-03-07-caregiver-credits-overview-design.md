# Caregiver Credits Overview — Design Doc

**Date**: 2026-03-07
**Status**: Approved

## Problem

Patients already have strong credit visibility in Polaris through the shared
header badge and dedicated billing/settings surfaces. Caregivers do not.
That mismatch is most noticeable for proxy workflows, where caregivers can
spend their own credits to run AI tools for proxy patients, but cannot quickly
confirm balance or navigate to billing from their main hub.

The result is a caregiver overview that is operationally rich but financially
blind: queue, tasks, and patient activity are clear, while credit readiness is
not.

## Approved Decisions

| Decision | Choice |
|----------|--------|
| Data shown | Caregiver's own credits only |
| Overview placement | `/dashboard/caregiver/overview` |
| Overview density | Compact summary card |
| Full billing surface | `/settings/credits` |
| Overview CTA | Link to Settings > Credits |
| Purchase entry point | Settings page only |
| Non-proxy patient balances | Hidden from caregiver UI |
| Persistent header/sidebar badge | No |

## Current State

- Patients get visible credit status from `CreditBalanceBadge` in the patient
  shell and full billing details in `app/routes/dashboard/billing.tsx` and
  `app/routes/settings/credits.tsx`.
- Caregiver overview in `app/routes/dashboard/caregiver-overview.tsx` focuses
  on queue state, patient relationships, proxy patients, tasks, and recent
  activity.
- The caregiver shell in `app/components/caregiver/layout/header.tsx` and
  `app/components/caregiver/layout/sidebar.tsx` does not expose any billing UI.
- `app/routes/settings/credits.tsx` and the settings menu currently behave as a
  patient-only surface.
- Proxy workflows already resolve billing to the caregiver owner via
  `resolveProxyContext`, so the product already has a caregiver-owned wallet
  concept for proxy actions.

## Goals

- Give caregivers immediate awareness of their own available credits.
- Keep the overview page compact and high-signal.
- Move full billing management and purchase flows into Settings.
- Preserve a simple mental model: overview for awareness, settings for
  management.

## Non-Goals

- No persistent caregiver credit badge in the global header or sidebar.
- No transaction history or deduction table on the overview page.
- No purchase dialog launched directly from the overview page.
- No patient credit balance shown inside caregiver workspaces.
- No changes to non-proxy billing ownership rules.

## UX Design

### Placement

Add a new compact credit summary card to the caregiver overview page between
`QuickActions` and the existing four metric cards.

- Desktop: the credit card sits in the top overview band and reads as account
  status, not as a queue KPI.
- Mobile: the credit card stacks full-width and keeps the same 44px minimum
  touch-target standard already used in the caregiver UI.

### Card Content

The compact card should include:

- a clear title such as `Credits`
- the caregiver's available credits as the primary number
- an optional free-trial indicator when free-trial credits remain
- a short helper line explaining that the balance is used for proxy patient AI
  analyses
- a single CTA: `Manage credits` → `/settings/credits`

### Interaction Model

- The overview card is informational first.
- The CTA always navigates to Settings; it never opens Stripe or a purchase
  dialog directly.
- Zero balance is still shown prominently because it is actionable state.

## Data and Routing

### Credit Source

Reuse `getCreditBalance(user.id)` from `app/lib/services/credits.server.ts`.
The overview card always reflects the authenticated caregiver's own wallet.

### Loader Shape

The caregiver overview loader should return a dedicated credit summary payload
rather than mixing billing information into unrelated queue/task data.

Recommended shape:

```ts
type CaregiverCreditSummary =
  | {
      status: "ready";
      balance: number;
      freeTrialRemaining: number;
    }
  | {
      status: "unavailable";
    };
```

### Settings Destination

`/settings/credits` becomes a role-aware self-service billing page for patient
and caregiver accounts.

- caregivers can view their own balance and transactions there
- caregivers can purchase credits there
- unsupported roles continue to redirect away

The overview card never points to a caregiver-specific billing route. It uses
the shared settings route so the caregiver learns one stable destination for
billing.

## Components

Create a dedicated caregiver-facing card component:

- `app/components/caregiver/dashboard/credit-summary-card.tsx`

Design requirements:

- use existing `Card` primitives to stay visually aligned with the overview
  page
- reuse the amber/coin/gift visual language from existing credit UI so billing
  feels consistent across personas
- keep copy concise and localized
- use a single CTA button with `asChild` linking to `/settings/credits`

## Error Handling and Observability

Credit failures should not take down the caregiver overview.

- If `getCreditBalance` throws, log with `reportError`
- keep the rest of the overview payload intact
- render a muted fallback state such as `Credits unavailable`
- still show the `Manage credits` CTA so caregivers can recover in Settings

This makes credit visibility additive instead of making overview availability
depend on billing success.

## Localization

All overview-card copy must be localized.

New caregiver-specific keys should live under the caregiver dashboard section,
for example `dashboard.caregiver.creditsCard.*`, while reusing existing billing
phrasing where it already fits.

## Testing

### Route and Loader Coverage

- caregiver overview loader returns credit data on success
- caregiver overview loader returns an unavailable state when billing lookup
  fails, without failing the whole page
- settings credits loader allows caregivers and still rejects unsupported roles

### Component Coverage

- compact card renders balance state correctly
- free-trial indicator is hidden when value is zero
- unavailable fallback renders correctly
- CTA links to `/settings/credits`

### Regression Coverage

- settings menu shows the credits tab for caregivers
- locale audits continue to pass after new translation keys are added

## Rollout

- no migrations required
- no worker changes required
- no feature flag required
- rollout is a focused frontend + loader + settings access change

## Summary

The approved solution adds one compact credit-awareness surface to caregiver
overview and moves the full billing experience to Settings. It closes the
caregiver visibility gap without cluttering the caregiver shell, without
introducing per-patient billing confusion, and without changing how proxy
billing ownership already works.
