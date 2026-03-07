# Caregiver Credits Overview Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Show caregivers a compact credit summary on the overview page and send them to a role-aware `Settings > Credits` screen for full billing management and purchasing.

**Architecture:** Keep billing ownership tied to the authenticated caregiver account. First, open the shared settings credits route and settings menu to caregiver roles. Then add a small caregiver-specific credit summary card and wire the caregiver overview loader to fetch the caregiver's own credit balance with graceful fallback when billing lookup fails.

**Tech Stack:** React Router 7, React 19, TypeScript, Vitest, Polaris i18n locale dictionaries, Drizzle-backed credit services

---

### Task 1: Open `Settings > Credits` to caregivers

**Files:**
- Modify: `app/routes/settings/credits.tsx`
- Modify: `app/components/settings/settings-menu.tsx`
- Test: `tests/settings-credits.route.test.tsx`

**Step 1: Write the failing tests**

Create `tests/settings-credits.route.test.tsx` with cases for:

```ts
it("allows caregiver users to load credits settings", async () => {
  mockRequireUser.mockResolvedValue({
    user: { id: "caregiver-1", role: "caregiver_support" },
  });
  mockGetCreditBalance.mockResolvedValue({
    userId: "caregiver-1",
    balance: 24,
    reservedBalance: 0,
    freeTrialRemaining: 0,
    lifetimePurchased: 45,
    lifetimeUsed: 21,
    freeTrialUsed: 0,
  });
  mockGetTransactionHistory.mockResolvedValue([]);

  const { loader } = await import("~/routes/settings/credits");
  const result = await loader({
    request: new Request("https://polaris.test/settings/credits"),
  } as never);

  expect(result).toMatchObject({ data: expect.any(Object) });
});

it("still redirects unsupported roles to account settings", async () => {
  mockRequireUser.mockResolvedValue({
    user: { id: "admin-1", role: "admin" },
  });

  const { loader } = await import("~/routes/settings/credits");

  await expect(
    loader({
      request: new Request("https://polaris.test/settings/credits"),
    } as never),
  ).rejects.toMatchObject({
    status: 302,
    headers: expect.objectContaining({ get: expect.any(Function) }),
  });
});
```

Also add a menu assertion that caregiver users see the `/settings/credits` tab.

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/settings-credits.route.test.tsx
```

Expected: FAIL because caregiver users are currently redirected and the menu
still hides the credits tab.

**Step 3: Implement the minimal role-aware access change**

In `app/routes/settings/credits.tsx`:

```ts
if (!isPatientRole(user.role) && !isCaregiverRole(user.role)) {
  throw redirect("/settings/account");
}
```

In `app/components/settings/settings-menu.tsx`:

```ts
const showCredits =
  isPatientRole(user.role) || isCaregiverRole(user.role);

...(showCredits
  ? [
      {
        title: t.credits,
        url: href("/settings/credits"),
        icon: CoinsIcon,
      },
    ]
  : [])
```

Keep the route shared; do not create a caregiver-only settings credits route.

**Step 4: Re-run the focused test and typecheck the touched files**

Run:

```bash
pnpm test tests/settings-credits.route.test.tsx
pnpm typecheck
```

Expected: PASS.

**Step 5: Commit**

```bash
git add app/routes/settings/credits.tsx app/components/settings/settings-menu.tsx tests/settings-credits.route.test.tsx
git commit -m "feat(settings): allow caregivers to manage credits"
```

---

### Task 2: Add the compact caregiver credit summary card

**Files:**
- Create: `app/components/caregiver/dashboard/credit-summary-card.tsx`
- Modify: `app/lib/i18n/locales/ar.ts`
- Modify: `app/lib/i18n/locales/de.ts`
- Modify: `app/lib/i18n/locales/en.ts`
- Modify: `app/lib/i18n/locales/es.ts`
- Modify: `app/lib/i18n/locales/fr.ts`
- Modify: `app/lib/i18n/locales/id.ts`
- Modify: `app/lib/i18n/locales/ja.ts`
- Modify: `app/lib/i18n/locales/ko.ts`
- Modify: `app/lib/i18n/locales/ms.ts`
- Modify: `app/lib/i18n/locales/sw.ts`
- Modify: `app/lib/i18n/locales/th.ts`
- Modify: `app/lib/i18n/locales/vi.ts`
- Modify: `app/lib/i18n/locales/zh-Hant.ts`
- Modify: `app/lib/i18n/locales/zh.ts`
- Test: `tests/caregiver-credit-summary-card.test.tsx`

**Step 1: Write the failing component test**

Create `tests/caregiver-credit-summary-card.test.tsx` with cases for ready and
unavailable states:

```tsx
it("renders the caregiver balance and manage link", () => {
  const tree = create(
    <I18nProvider language="en" dictionary={testDictionary}>
      <CreditSummaryCard
        summary={{ status: "ready", balance: 36, freeTrialRemaining: 18 }}
        to="/settings/credits"
      />
    </I18nProvider>,
  );

  expect(tree.toJSON()).toMatchSnapshot();
});

it("renders the unavailable fallback without a free-trial badge", () => {
  const tree = create(
    <I18nProvider language="en" dictionary={testDictionary}>
      <CreditSummaryCard
        summary={{ status: "unavailable" }}
        to="/settings/credits"
      />
    </I18nProvider>,
  );

  expect(tree.toJSON()).toMatchSnapshot();
});
```

Use a test dictionary that includes the new
`dashboard.caregiver.creditsCard.*` keys.

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/caregiver-credit-summary-card.test.tsx
```

Expected: FAIL because the component and translation keys do not exist yet.

**Step 3: Implement the component and localized copy**

Create `app/components/caregiver/dashboard/credit-summary-card.tsx` with a
small discriminated-union API:

```ts
type CaregiverCreditSummary =
  | { status: "ready"; balance: number; freeTrialRemaining: number }
  | { status: "unavailable" };
```

Implementation requirements:

- use `Card`, `CardContent`, `Button`, and `Link`
- use `CoinsIcon` for the title/value area
- show the free-trial badge only when `freeTrialRemaining > 0`
- reuse existing billing copy where it fits, but add new caregiver-specific
  keys for title, helper text, unavailable text, and CTA label
- keep the CTA as a plain link to `/settings/credits`

Add these new keys under `dashboard.caregiver.creditsCard` in every locale
file:

```ts
creditsCard: {
  title: "Credits",
  description: "Used for proxy patient analyses.",
  unavailable: "Credits unavailable",
  cta: "Manage credits",
},
```

Translate them appropriately per locale instead of leaving English fallbacks in
non-English files.

**Step 4: Re-run component and localization verification**

Run:

```bash
pnpm test tests/caregiver-credit-summary-card.test.tsx
pnpm test tests/i18n-locales-audit.test.ts
pnpm check:i18n
```

Expected: PASS.

**Step 5: Commit**

```bash
git add app/components/caregiver/dashboard/credit-summary-card.tsx app/lib/i18n/locales/ar.ts app/lib/i18n/locales/de.ts app/lib/i18n/locales/en.ts app/lib/i18n/locales/es.ts app/lib/i18n/locales/fr.ts app/lib/i18n/locales/id.ts app/lib/i18n/locales/ja.ts app/lib/i18n/locales/ko.ts app/lib/i18n/locales/ms.ts app/lib/i18n/locales/sw.ts app/lib/i18n/locales/th.ts app/lib/i18n/locales/vi.ts app/lib/i18n/locales/zh-Hant.ts app/lib/i18n/locales/zh.ts tests/caregiver-credit-summary-card.test.tsx
git commit -m "feat(caregiver): add compact credits summary card"
```

---

### Task 3: Load caregiver credits on overview and render fallback safely

**Files:**
- Modify: `app/routes/dashboard/caregiver-overview.tsx`
- Test: `tests/caregiver-overview-credits.test.tsx`

**Step 1: Write the failing route test**

Create `tests/caregiver-overview-credits.test.tsx` with loader coverage for
success and billing failure:

```ts
it("includes caregiver credit summary in the overview payload", async () => {
  mockRequireUser.mockResolvedValue({
    user: { id: "caregiver-1", role: "caregiver_support", name: "Ari" },
  });
  mockGetCreditBalance.mockResolvedValue({
    userId: "caregiver-1",
    balance: 18,
    reservedBalance: 0,
    lifetimePurchased: 18,
    lifetimeUsed: 0,
    freeTrialUsed: 0,
    freeTrialRemaining: 36,
  });

  const { loader } = await import("~/routes/dashboard/caregiver-overview");
  const result = await loader({
    request: new Request("https://polaris.test/dashboard/caregiver/overview"),
  } as never);

  expect(result.data.creditSummary).toEqual({
    status: "ready",
    balance: 18,
    freeTrialRemaining: 36,
  });
});

it("keeps the overview page alive when the credit lookup fails", async () => {
  mockGetCreditBalance.mockRejectedValue(new Error("boom"));

  const { loader } = await import("~/routes/dashboard/caregiver-overview");
  const result = await loader({
    request: new Request("https://polaris.test/dashboard/caregiver/overview"),
  } as never);

  expect(result.data.creditSummary).toEqual({ status: "unavailable" });
  expect(mockReportError).toHaveBeenCalledWith(
    "caregiver_overview_credit_summary_failed",
    expect.any(Error),
    { caregiverId: "caregiver-1" },
  );
});
```

Add a render assertion that the overview includes a link to
`/settings/credits`.

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/caregiver-overview-credits.test.tsx
```

Expected: FAIL because the loader does not fetch credit data and the page does
not render the new card.

**Step 3: Wire the loader and page**

In `app/routes/dashboard/caregiver-overview.tsx`:

- import `getCreditBalance` from `~/lib/services/credits.server`
- import `reportError` from `~/lib/utils/error-reporting.server`
- fetch credit balance alongside the existing overview queries
- map success to:

```ts
{
  status: "ready",
  balance: creditBalance.balance,
  freeTrialRemaining: creditBalance.freeTrialRemaining,
}
```

- map failures to:

```ts
{ status: "unavailable" }
```

- render `<CreditSummaryCard summary={creditSummary} to="/settings/credits" />`
  directly below `<QuickActions />`

Do not add any credit UI to `app/components/caregiver/layout/header.tsx` or
`app/components/caregiver/layout/sidebar.tsx`.

**Step 4: Re-run the focused test and broader checks**

Run:

```bash
pnpm test tests/caregiver-overview-credits.test.tsx
pnpm typecheck
pnpm check
```

Expected: PASS.

**Step 5: Commit**

```bash
git add app/routes/dashboard/caregiver-overview.tsx tests/caregiver-overview-credits.test.tsx
git commit -m "feat(caregiver): surface credits on overview"
```

---

### Task 4: Final verification sweep

**Files:**
- Modify: `docs/plans/2026-03-07-caregiver-credits-overview-design.md`
- Modify: `docs/plans/2026-03-07-caregiver-credits-overview.md`

**Step 1: Run the full focused verification set**

Run:

```bash
pnpm test tests/settings-credits.route.test.tsx
pnpm test tests/caregiver-credit-summary-card.test.tsx
pnpm test tests/caregiver-overview-credits.test.tsx
pnpm test tests/i18n-locales-audit.test.ts
pnpm check:i18n
pnpm typecheck
```

Expected: PASS.

**Step 2: Run a final formatter/lint pass**

Run:

```bash
pnpm check
```

Expected: PASS with no touched-file issues.

**Step 3: Update the docs if implementation diverged**

If any file names, copy keys, or test files changed during implementation,
update these plan docs so they continue to reflect reality.

**Step 4: Smoke-check the UX manually**

Run:

```bash
pnpm dev
```

Manual checklist:

- caregiver overview shows the new credit card
- button navigates to `/settings/credits`
- caregiver settings page shows billing history and purchase CTA
- admin still does not see the credits tab in settings

**Step 5: Commit**

```bash
git add docs/plans/2026-03-07-caregiver-credits-overview-design.md docs/plans/2026-03-07-caregiver-credits-overview.md
git commit -m "docs: finalize caregiver credits overview plan"
```
