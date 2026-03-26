# Caregiver Professional Visibility And Tools Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make professional caregiver membership visible on the caregiver dashboard and surface professional tools there, while fixing the underlying auth/session bug that currently hides professional access.

**Architecture:** First fix the session source of truth by exposing `isProfessional` through Better Auth so all route-level guards see the real membership state. Then extend the caregiver overview loader/UI to show professional status and add a dashboard-level professional tools section that gives caregivers direct entry points into patient/proxy-scoped HIS/EMR export and Patient Education workflows.

**Tech Stack:** React Router SSR, Better Auth, TypeScript, Vitest, Drizzle, existing Polaris caregiver dashboard and Explore components.

---

### Task 1: Expose Professional Membership In Auth Session

**Files:**
- Modify: `app/lib/auth/auth.server.ts`
- Test: `tests/` auth/session coverage near existing professional explore tests or a new focused auth test

**Step 1: Write the failing test**

Add a focused test proving that the auth config exposes `isProfessional` as a user additional field. Keep it narrow: assert the config shape rather than building a full auth roundtrip if that is simpler and already consistent with the repo’s auth tests.

**Step 2: Run test to verify it fails**

Run: `pnpm vitest <new-or-updated-auth-test-file>`

Expected: FAIL because `isProfessional` is not present in the Better Auth `additionalFields` config.

**Step 3: Write minimal implementation**

In `app/lib/auth/auth.server.ts`, add:
- `isProfessional: createFieldAttribute("boolean", { required: false })`

Do not add unrelated membership metadata yet unless it is directly needed by the approved UI.

**Step 4: Run test to verify it passes**

Run: `pnpm vitest <new-or-updated-auth-test-file>`

Expected: PASS.

**Step 5: Commit**

```bash
git add app/lib/auth/auth.server.ts <new-or-updated-auth-test-file>
git commit -m "fix: expose professional membership in auth session"
```

### Task 2: Cover Session-Driven Professional Gating Regression

**Files:**
- Modify: `tests/routes/explore-pro-features.test.ts`
- Modify: `tests/explore-pro-features.integration.test.ts`

**Step 1: Write the failing test**

Extend existing proxy Explore tests with a case documenting the real regression:
- when `requireUser()` returns a caregiver user object without `isProfessional`, loader output must behave as non-professional
- when the user object includes `isProfessional: true`, professional loader data is returned

The point is to encode the dependency on session shape so the regression is visible in tests.

**Step 2: Run test to verify it fails**

Run: `pnpm vitest tests/routes/explore-pro-features.test.ts tests/explore-pro-features.integration.test.ts`

Expected: the new regression case fails before the auth-session fix is wired in.

**Step 3: Write minimal implementation**

Update mocks or expectations only as needed to reflect the corrected session shape. Avoid broad test rewrites.

**Step 4: Run test to verify it passes**

Run: `pnpm vitest tests/routes/explore-pro-features.test.ts tests/explore-pro-features.integration.test.ts`

Expected: PASS.

**Step 5: Commit**

```bash
git add tests/routes/explore-pro-features.test.ts tests/explore-pro-features.integration.test.ts
git commit -m "test: cover professional session gating"
```

### Task 3: Add Professional Membership Visibility To Caregiver Overview

**Files:**
- Modify: `app/routes/dashboard/caregiver-overview.tsx`
- Modify: `app/lib/i18n/locales/en.ts`
- Test: add or update a caregiver overview route/component test under `tests/`

**Step 1: Write the failing test**

Add a focused caregiver overview test that expects:
- loader data to include `isProfessional`
- the rendered overview to show a professional badge or status card when `isProfessional` is true
- a non-professional caregiver sees the non-professional state copy instead

Keep the UI assertion concrete and stable. Prefer one small status block over scattered text assertions.

**Step 2: Run test to verify it fails**

Run: `pnpm vitest <caregiver-overview-test-file>`

Expected: FAIL because the loader/UI currently expose no membership state.

**Step 3: Write minimal implementation**

In `app/routes/dashboard/caregiver-overview.tsx`:
- extend `LoaderData.caregiver` with `isProfessional: boolean`
- populate it from `user.isProfessional`
- render a compact professional status block near the page header or credit summary

UI requirements:
- clear “Professional” badge/state when true
- concise explanatory copy for what it unlocks
- non-professional fallback text when false
- preserve existing caregiver dashboard visual language

In `app/lib/i18n/locales/en.ts`, add only the strings needed for:
- professional badge label
- professional/unlocked description
- non-professional description

**Step 4: Run test to verify it passes**

Run: `pnpm vitest <caregiver-overview-test-file>`

Expected: PASS.

**Step 5: Commit**

```bash
git add app/routes/dashboard/caregiver-overview.tsx app/lib/i18n/locales/en.ts <caregiver-overview-test-file>
git commit -m "feat: show professional membership on caregiver dashboard"
```

### Task 4: Surface Professional Tools On The Caregiver Dashboard

**Files:**
- Modify: `app/routes/dashboard/caregiver-overview.tsx`
- Create or Modify: a caregiver dashboard component for professional tools, for example `app/components/caregiver/dashboard/professional-tools-panel.tsx`
- Possibly modify: `app/components/explore/his-export-card.tsx`
- Possibly modify: `app/components/explore/patient-education-card.tsx`
- Modify: `app/lib/i18n/locales/en.ts`
- Test: new or updated caregiver overview/dashboard tests

**Step 1: Write the failing test**

Add a test that expects the caregiver overview to show a professional tools section when `isProfessional` is true.

The section should:
- render only for professional caregivers
- provide direct actions for HIS/EMR Clinical Input Generator and Patient Education Report
- clearly indicate patient-specific context is required if no patient/proxy context is selected yet

Recommended concrete assertion:
- professional caregiver sees a “Professional tools” section with the two tool names
- non-professional caregiver does not see that section

**Step 2: Run test to verify it fails**

Run: `pnpm vitest <caregiver-overview-test-file>`

Expected: FAIL because no caregiver-dashboard professional tools section exists today.

**Step 3: Write minimal implementation**

Recommended implementation:
- add a reusable `ProfessionalToolsPanel` component under caregiver dashboard components
- show it only when `caregiver.isProfessional` is true
- source candidate destinations from existing caregiver data already loaded on overview:
  - accepted patients
  - proxy patients
- for each tool, provide practical entry actions such as:
  - “Open proxy Explore” for proxy patients
  - “Open patient workspace” or equivalent patient-specific launch path if non-proxy caregiver-supported patients need a handoff

Keep scope controlled:
- do not redesign all Explore routing in this task
- do not duplicate the full proxy Explore card logic on overview unless it can be done with existing actions cleanly
- do provide discoverable tool access from the dashboard itself, which satisfies the approved product direction

If feasible without route churn, include a simple patient/proxy picker inside the panel; otherwise, render grouped launch links/cards for each available patient context.

**Step 4: Run test to verify it passes**

Run: `pnpm vitest <caregiver-overview-test-file>`

Expected: PASS.

**Step 5: Commit**

```bash
git add app/routes/dashboard/caregiver-overview.tsx app/components/caregiver/dashboard/professional-tools-panel.tsx app/lib/i18n/locales/en.ts <caregiver-overview-test-file>
git commit -m "feat: surface professional tools on caregiver dashboard"
```

### Task 5: Tighten Explore Route Messaging And Fallbacks

**Files:**
- Modify: `app/routes/dashboard/explore.tsx`
- Modify: `app/routes/dashboard/proxy.$proxyPatientId/explore.tsx`
- Modify: relevant tests in `tests/routes/explore-pro-features.test.ts` and `tests/explore-pro-features.integration.test.ts`

**Step 1: Write the failing test**

Add a small route/UI test proving the application behaves coherently after the dashboard change:
- patient self-serve Explore continues to hide professional tools
- proxy Explore still shows professional cards only for professional caregivers
- caregiver dashboard now acts as the discoverable entry point

**Step 2: Run test to verify it fails**

Run: `pnpm vitest tests/routes/explore-pro-features.test.ts tests/explore-pro-features.integration.test.ts`

Expected: FAIL on the new expectation or messaging.

**Step 3: Write minimal implementation**

In `app/routes/dashboard/explore.tsx`:
- keep self-serve patient behavior unchanged
- add or refine comments/copy so the route behavior matches the new caregiver-dashboard entry model

In `app/routes/dashboard/proxy.$proxyPatientId/explore.tsx`:
- keep professional gating based on `isUserProfessional(user)`
- ensure no assumptions rely on stale session shape

Avoid broad navigation rewrites in this task.

**Step 4: Run test to verify it passes**

Run: `pnpm vitest tests/routes/explore-pro-features.test.ts tests/explore-pro-features.integration.test.ts`

Expected: PASS.

**Step 5: Commit**

```bash
git add app/routes/dashboard/explore.tsx app/routes/dashboard/proxy.$proxyPatientId/explore.tsx tests/routes/explore-pro-features.test.ts tests/explore-pro-features.integration.test.ts
git commit -m "test: align explore flows with caregiver professional entry points"
```

### Task 6: Full Verification

**Files:**
- No code changes unless a failing verification reveals a real defect

**Step 1: Run focused tests**

Run:

```bash
pnpm vitest <new-or-updated-auth-test-file> <caregiver-overview-test-file> tests/routes/explore-pro-features.test.ts tests/explore-pro-features.integration.test.ts
```

Expected: PASS.

**Step 2: Run static verification**

Run:

```bash
pnpm typecheck
pnpm check
```

Expected: PASS.

**Step 3: Perform manual smoke check**

Verify locally:
- admin grants professional membership
- professional caregiver signs in and sees badge/status on caregiver overview
- professional caregiver sees professional tools on caregiver dashboard
- launching into a proxy patient Explore page shows HIS/EMR Export and Patient Education cards
- non-professional caregiver does not see those dashboard tools

**Step 4: Commit verification-related fixes if needed**

If any verification fix is required, keep it minimal and create a final commit describing the specific defect fixed.

**Step 5: Final integration commit**

```bash
git add .
git commit -m "feat: expose professional caregiver status and tools"
```
