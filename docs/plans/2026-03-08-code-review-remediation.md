# Code Review Remediation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Eliminate the confirmed March 8, 2026 code-review findings across payments, worker logging, messaging correctness, dashboard aggregates, CORS, and frontend messaging UX without broad refactors.

**Architecture:** Fix the highest-risk issues first. Start with transactional payment hardening and shared worker-log redaction, then repair messaging server correctness before touching the messaging UI so the frontend can rely on stable backend behavior. Finish with narrow aggregate/CORS/accessibility cleanups and a focused regression pass.

**Tech Stack:** React Router 7, React 19, TypeScript, Vitest, react-test-renderer, Drizzle ORM, Cloudflare Workers/D1/Queues, Biome

---

### Task 1: Harden Stripe checkout fulfillment idempotency

**Files:**
- Create: `tests/stripe.webhook.route.test.ts`
- Modify: `app/routes/api/stripe.webhook.ts`
- Modify: `app/lib/services/credits.server.ts`
- Modify: `app/lib/services/stripe.server.ts`
- Modify: `app/lib/database/schema.ts`
- Create: `drizzle/0016_harden_stripe_webhook_idempotency.sql`

**Step 1: Write the failing tests**

Create `tests/stripe.webhook.route.test.ts` with two regressions:

```ts
it("grants credits only once when the same completed session is processed twice", async () => {
  await seedPendingCheckoutSession({
    sessionId: "cs_test_1",
    userId: "user-1",
    creditsPurchased: 50,
  });

  await handleCompletedSession({
    id: "cs_test_1",
    metadata: { userId: "user-1", credits: "50" },
  });
  await handleCompletedSession({
    id: "cs_test_1",
    metadata: { userId: "user-1", credits: "50" },
  });

  expect(await getBalance("user-1")).toBe(50);
  expect(await countPurchaseTransactions("cs_test_1")).toBe(1);
  expect(await getCheckoutStatus("cs_test_1")).toBe("completed");
});

it("rolls back the balance change if checkout completion cannot finish", async () => {
  await seedPendingCheckoutSession({
    sessionId: "cs_test_2",
    userId: "user-2",
    creditsPurchased: 25,
  });
  vi.mocked(markCheckoutSessionCompletedRecord).mockRejectedValueOnce(
    new Error("db-write-failed"),
  );

  await expect(
    handleCompletedSession({
      id: "cs_test_2",
      metadata: { userId: "user-2", credits: "25" },
    }),
  ).rejects.toThrow("db-write-failed");

  expect(await getBalance("user-2")).toBe(0);
  expect(await countPurchaseTransactions("cs_test_2")).toBe(0);
  expect(await getCheckoutStatus("cs_test_2")).toBe("pending");
});
```

Prefer testing a new transactional helper directly rather than over-mocking the
route.

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/stripe.webhook.route.test.ts
```

Expected: FAIL because the current implementation does a read-then-update-
then-insert flow with no transaction or unique DB guard.

**Step 3: Implement the minimal transactional fix**

Add a single helper in `app/lib/services/stripe.server.ts` that owns checkout
completion and credit fulfillment atomically:

```ts
export async function fulfillCheckoutSessionPurchase(args: {
  sessionId: string;
  userId: string;
  credits: number;
  paymentIntentId?: string;
}) {
  await db.transaction(async (tx) => {
    const session = await tx.query.stripeCheckoutSessions.findFirst({
      where: eq(stripeCheckoutSessions.id, args.sessionId),
    });

    if (!session || session.status === "completed") return;

    await ensureCreditBalanceRow(tx, args.userId);

    await tx.insert(creditTransactions).values({
      id: crypto.randomUUID(),
      userId: args.userId,
      type: "purchase",
      amount: args.credits,
      balanceAfter: 0,
      stripeSessionId: args.sessionId,
      stripePaymentIntentId: args.paymentIntentId ?? null,
      description: `Purchased ${args.credits} credits`,
      createdAt: new Date(),
    });

    await tx.update(creditBalances).set({
      balance: sql`${creditBalances.balance} + ${args.credits}`,
      lifetimePurchased: sql`${creditBalances.lifetimePurchased} + ${args.credits}`,
      updatedAt: new Date(),
    }).where(eq(creditBalances.userId, args.userId));

    const [updatedBalance] = await tx
      .select({ balance: creditBalances.balance })
      .from(creditBalances)
      .where(eq(creditBalances.userId, args.userId));

    await tx.update(creditTransactions).set({
      balanceAfter: updatedBalance?.balance ?? args.credits,
    }).where(eq(creditTransactions.stripeSessionId, args.sessionId));

    await tx.update(stripeCheckoutSessions).set({
      status: "completed",
      paymentIntentId: args.paymentIntentId ?? null,
      completedAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(stripeCheckoutSessions.id, args.sessionId));
  });
}
```

Also:

- add a unique index on `credit_transactions.stripeSessionId`
- update `app/routes/api/stripe.webhook.ts` to call the new helper instead of
  `addCredits()` + `markCheckoutSessionCompleted()` separately
- keep `addCredits()` for non-Stripe admin/service use only, or refactor it to
  delegate to smaller internal helpers

**Step 4: Re-run focused verification**

Run:

```bash
pnpm test tests/stripe.webhook.route.test.ts
pnpm typecheck
```

Expected: PASS.

**Step 5: Commit**

```bash
git add tests/stripe.webhook.route.test.ts app/routes/api/stripe.webhook.ts app/lib/services/credits.server.ts app/lib/services/stripe.server.ts app/lib/database/schema.ts drizzle/0016_harden_stripe_webhook_idempotency.sql
git commit -m "fix(payments): make stripe fulfillment idempotent"
```

---

### Task 2: Redact worker logs and trim sensitive metadata

**Files:**
- Create: `tests/worker-logger.redaction.test.ts`
- Create: `workers/shared/redaction.ts`
- Modify: `workers/shared/logger.ts`
- Modify: `workers/api/index.ts`
- Modify: `workers/doc/index.ts`
- Modify: `workers/deep-search/index.ts`
- Modify: `workers/guideline/index.ts`
- Modify: `workers/molecular-tumor-board/index.ts`
- Modify: `workers/notifications/index.ts`
- Modify: `workers/pdf/index.ts`
- Modify: `workers/second-opinion/index.ts`
- Modify: `workers/shared/report-pdf.ts`
- Modify: `workers/trial-matcher/index.ts`

**Step 1: Write the failing tests**

Create `tests/worker-logger.redaction.test.ts` with console-spy coverage for
IDs, emails, storage keys, and long mixed tokens:

```ts
it("redacts common PHI-like identifiers before emitting logs", () => {
  const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  const logger = createLogger("worker", { requestId: "req-1" });

  logger.error("boom", {
    patientId: "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
    documentId: "550e8400-e29b-41d4-a716-446655440000",
    email: "patient@example.com",
    storageKey: "patients/user-1/docs/report.pdf",
  });

  const [, payload] = errorSpy.mock.calls[0] ?? [];
  expect(JSON.stringify(payload)).not.toContain("patient@example.com");
  expect(JSON.stringify(payload)).not.toContain("550e8400-e29b-41d4-a716-446655440000");
  expect(JSON.stringify(payload)).not.toContain("patients/user-1/docs/report.pdf");
});
```

Add a second test that verifies safe meta survives:

```ts
expect(payload).toEqual(
  expect.objectContaining({ scope: "worker", queue: "AI_QUEUE", attempts: 2 }),
);
```

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/worker-logger.redaction.test.ts
```

Expected: FAIL because `workers/shared/logger.ts` currently serializes raw meta
without redaction.

**Step 3: Implement shared redaction and reduce hot-path detail**

Create `workers/shared/redaction.ts` with worker-safe string/key redaction.
Mirror the same classes already used for metrics redaction:

```ts
const SENSITIVE_KEYS = new Set([
  "patientId",
  "documentId",
  "reportId",
  "storageKey",
  "email",
  "uploadedBy",
]);

export function redactLogMeta(value: unknown): unknown {
  // recurse through arrays/objects
  // redact known keys
  // redact emails, UUIDs, long mixed tokens, and path-like storage keys in strings
}
```

Wire it into `workers/shared/logger.ts`:

```ts
const payload = serialiseMeta(redactLogMeta(mergedMeta) as LogMeta);
```

Then trim the noisiest log callsites so they log coarse state instead of raw
identifiers, for example in `workers/api/index.ts`:

```ts
context.logger.info("Received document upload request", {
  traceId: context.traceId,
  contentType: payload.contentType,
  priority: payload.priority,
  sizeBytes: payload.sizeBytes,
  hasMetadata: Boolean(payload.metadata),
});
```

Do the same for the queue/status logs in the files listed above: prefer counts,
statuses, queue names, and booleans over raw patient/report/document IDs.

**Step 4: Re-run focused verification**

Run:

```bash
pnpm test tests/worker-logger.redaction.test.ts
pnpm test tests/analytics.bindings-instrumentation.test.ts
pnpm typecheck
```

Expected: PASS.

**Step 5: Commit**

```bash
git add tests/worker-logger.redaction.test.ts workers/shared/redaction.ts workers/shared/logger.ts workers/api/index.ts workers/doc/index.ts workers/deep-search/index.ts workers/guideline/index.ts workers/molecular-tumor-board/index.ts workers/notifications/index.ts workers/pdf/index.ts workers/second-opinion/index.ts workers/shared/report-pdf.ts workers/trial-matcher/index.ts
git commit -m "fix(workers): redact sensitive log metadata"
```

---

### Task 3: Make messaging thread counters authoritative

**Files:**
- Modify: `tests/messaging.server.test.ts`
- Modify: `app/lib/services/messaging.server.ts`

**Step 1: Write the failing tests**

Add service regressions to `tests/messaging.server.test.ts`:

```ts
it("recomputes unread counts from stored messages after sends", async () => {
  const { patientId, caregiverId, threadId } = await seedPatientAndCaregiver();

  await sendMessage({
    threadId,
    senderId: patientId,
    senderRole: "patient",
    content: "first",
  });
  await sendMessage({
    threadId,
    senderId: patientId,
    senderRole: "patient",
    content: "second",
  });

  const [thread] = await context.db
    .select()
    .from(messageThreads)
    .where(eq(messageThreads.id, threadId));

  expect(thread?.unreadCountCaregiver).toBe(2);
  expect(thread?.unreadCountPatient).toBe(0);
});

it("keeps thread metadata consistent after mark-read and delete", async () => {
  const { patientId, caregiverId, threadId } = await seedPatientAndCaregiver();

  const sent = await sendMessage({
    threadId,
    senderId: patientId,
    senderRole: "patient",
    content: "latest message",
  });

  await markMessagesAsRead({ threadId, userId: caregiverId, userRole: "caregiver" });
  await deleteMessage({ messageId: sent.id, userId: patientId });

  const [thread] = await context.db
    .select()
    .from(messageThreads)
    .where(eq(messageThreads.id, threadId));

  expect(thread?.unreadCountCaregiver).toBe(0);
  expect(thread?.lastMessagePreview).not.toBe("latest message");
});
```

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/messaging.server.test.ts
```

Expected: FAIL because thread counters/previews are derived from stale thread
snapshots and deletes do not repair metadata.

**Step 3: Implement minimal authoritative metadata helpers**

In `app/lib/services/messaging.server.ts`, add two small helpers:

```ts
async function syncThreadUnreadCounts(threadId: string, now: Date) {
  const [counts] = await db
    .select({
      unreadCountPatient: sql<number>`sum(case when ${messages.readByPatient} = 0 and ${messages.deletedAt} is null then 1 else 0 end)`,
      unreadCountCaregiver: sql<number>`sum(case when ${messages.readByCaregiver} = 0 and ${messages.deletedAt} is null then 1 else 0 end)`,
    })
    .from(messages)
    .where(eq(messages.threadId, threadId));

  await db.update(messageThreads).set({
    unreadCountPatient: Number(counts?.unreadCountPatient ?? 0),
    unreadCountCaregiver: Number(counts?.unreadCountCaregiver ?? 0),
    updatedAt: now,
  }).where(eq(messageThreads.id, threadId));
}

async function syncThreadPreview(threadId: string, now: Date) {
  // select latest non-deleted message and repair lastMessageAt/lastMessagePreview
}
```

Then:

- replace stale `thread.unreadCountX + 1` updates in `sendMessage()` with an
  insert + `syncThreadUnreadCounts()` + `syncThreadPreview()`
- replace `markMessagesAsRead()` zeroing with `syncThreadUnreadCounts()`
- after `deleteMessage()`, call `syncThreadUnreadCounts()` and
  `syncThreadPreview()`

Keep the refactor local to `messaging.server.ts`; do not redesign the route
API.

**Step 4: Re-run focused verification**

Run:

```bash
pnpm test tests/messaging.server.test.ts
pnpm typecheck
```

Expected: PASS.

**Step 5: Commit**

```bash
git add tests/messaging.server.test.ts app/lib/services/messaging.server.ts
git commit -m "fix(messaging): sync thread metadata from source messages"
```

---

### Task 4: Reset conversation state when switching threads

**Files:**
- Create: `tests/dashboard-messages.route.test.tsx`
- Modify: `app/routes/dashboard/messages.tsx`
- Modify: `app/components/messaging/redesign/conversation-view.tsx`

**Step 1: Write the failing tests**

Create `tests/dashboard-messages.route.test.tsx` with thread-switch regressions:

```tsx
it("preserves includeArchived when selecting a thread", async () => {
  const setSearchParams = vi.fn();
  renderMessagesRoute({
    search: "?includeArchived=true",
    setSearchParams,
  });

  selectThread("thread-2");

  expect(setSearchParams).toHaveBeenCalledWith(
    expect.objectContaining({ threadId: "thread-2", includeArchived: "true" }),
  );
});

it("resets pagination state when the active thread changes", async () => {
  const renderer = renderConversationView({ threadId: "thread-1", hasManyMessages: true });
  await loadOlderMessages(renderer);
  rerenderConversationView(renderer, { threadId: "thread-2", hasManyMessages: false });

  expect(readOlderMessageCount(renderer)).toBe(0);
  expect(readHasMore(renderer)).toBe(false);
});
```

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/dashboard-messages.route.test.tsx
```

Expected: FAIL because `handleThreadSelect()` replaces the whole query string
and `ConversationView` retains per-thread local state.

**Step 3: Implement the minimal route/UI reset**

In `app/routes/dashboard/messages.tsx`:

```ts
const handleThreadSelect = (threadId: string) => {
  const next = new URLSearchParams(searchParams);
  next.set("threadId", threadId);
  next.delete("relationshipId");
  setSearchParams(next);
};
```

And render the conversation with a stable key:

```tsx
<ConversationView
  key={currentThread.id}
  thread={currentThread}
  ...
/>
```

Also add a small effect in `ConversationView` keyed on `thread.id` to reset
`olderMessages`, `loadingMore`, and `hasMore` so the component remains correct
even if it is ever reused without a `key`.

**Step 4: Re-run focused verification**

Run:

```bash
pnpm test tests/dashboard-messages.route.test.tsx
pnpm typecheck
```

Expected: PASS.

**Step 5: Commit**

```bash
git add tests/dashboard-messages.route.test.tsx app/routes/dashboard/messages.tsx app/components/messaging/redesign/conversation-view.tsx
git commit -m "fix(messages): reset state when switching threads"
```

---

### Task 5: Stop message history loads from auto-scrolling to the bottom

**Files:**
- Create: `tests/message-list.test.tsx`
- Modify: `app/components/messaging/redesign/message-list.tsx`

**Step 1: Write the failing tests**

Create `tests/message-list.test.tsx` with scroll-behavior regressions:

```tsx
it("scrolls on appended messages", () => {
  const scrollIntoView = vi.fn();
  mockScrollIntoView(scrollIntoView);
  const renderer = renderMessageList({ messages: [m1] });

  rerenderMessageList(renderer, { messages: [m1, m2] });

  expect(scrollIntoView).toHaveBeenCalled();
});

it("does not scroll when older history is prepended", () => {
  const scrollIntoView = vi.fn();
  mockScrollIntoView(scrollIntoView);
  const renderer = renderMessageList({ messages: [m2, m3] });

  rerenderMessageList(renderer, { messages: [m1, m2, m3] });

  expect(scrollIntoView).not.toHaveBeenCalled();
});
```

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/message-list.test.tsx
```

Expected: FAIL because the current effect scrolls whenever `messages.length`
changes.

**Step 3: Implement a minimal append-vs-prepend heuristic**

In `app/components/messaging/redesign/message-list.tsx`, track the previous
first and last message IDs:

```ts
const previousBoundsRef = useRef<{ firstId: string | null; lastId: string | null }>({
  firstId: null,
  lastId: null,
});

useEffect(() => {
  const nextFirstId = messages[0]?.id ?? null;
  const nextLastId = messages[messages.length - 1]?.id ?? null;
  const previous = previousBoundsRef.current;

  const appended = previous.lastId && nextLastId !== previous.lastId;
  const prepended = previous.firstId && nextFirstId !== previous.firstId && nextLastId === previous.lastId;

  if ((appended || optimisticMessage) && !prepended) {
    messagesEndRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  previousBoundsRef.current = { firstId: nextFirstId, lastId: nextLastId };
}, [messages, optimisticMessage, prefersReducedMotion]);
```

Do not over-engineer a virtualized list here.

**Step 4: Re-run focused verification**

Run:

```bash
pnpm test tests/message-list.test.tsx
pnpm typecheck
```

Expected: PASS.

**Step 5: Commit**

```bash
git add tests/message-list.test.tsx app/components/messaging/redesign/message-list.tsx
git commit -m "fix(messages): avoid scroll jumps when loading history"
```

---

### Task 6: Repair composer state, touch targets, and small messaging accessibility gaps

**Files:**
- Create: `tests/message-composer.test.tsx`
- Modify: `app/components/messaging/redesign/message-composer.tsx`
- Modify: `app/components/messaging/redesign/message-bubble.tsx`
- Modify: `app/components/messaging/redesign/conversation-sidebar.tsx`
- Modify: `app/routes/settings/password.tsx`

**Step 1: Write the failing tests**

Create `tests/message-composer.test.tsx` with focused regressions:

```tsx
it("does not clear the draft until the send succeeds", async () => {
  const fetcher = createMockFetcher({ state: "idle", data: undefined });
  const renderer = renderComposer({ fetcher });

  typeIntoComposer(renderer, "hello");
  submitComposer(renderer);

  expect(readComposerValue(renderer)).toBe("hello");
});

it("recomputes textarea height as the draft changes", async () => {
  const renderer = renderComposer();
  typeIntoComposer(renderer, "line 1\nline 2\nline 3");
  expect(readTextareaHeight(renderer)).not.toBe("auto");
});
```

Add lightweight class assertions for the two touch-target issues:

```tsx
expect(findConversationSearchInput(renderer).props.className).toContain("h-11");
expect(findActionButton(renderer).props.className).toContain("h-11");
expect(findActionButton(renderer).props.className).toContain("w-11");
```

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/message-composer.test.tsx
```

Expected: FAIL because the draft clears immediately, autosize only runs on
mount, and touch targets are undersized.

**Step 3: Implement the minimal UX repairs**

In `app/components/messaging/redesign/message-composer.tsx`:

```ts
const submittedValueRef = useRef<string | null>(null);

useEffect(() => {
  const textarea = textareaRef.current;
  if (!textarea) return;
  textarea.style.height = "auto";
  textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`;
}, [value]);

const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault();
  if (!value.trim()) return;
  submittedValueRef.current = value;
  fetcher.submit(formData, { method: "post" });
};

useEffect(() => {
  if (fetcher.state !== "idle") return;
  if (fetcher.data?.status === "success") {
    setValue("");
    submittedValueRef.current = null;
  }
}, [fetcher.state, fetcher.data]);
```

Then:

- bump message action trigger to at least `h-11 w-11`
- make the action affordance visible on touch/coarse pointer layouts instead of
  hover-only
- bump the sidebar search input from `h-9` to `h-11`
- add `rel="noopener noreferrer"` to the `_blank` link in
  `app/routes/settings/password.tsx`

**Step 4: Re-run focused verification**

Run:

```bash
pnpm test tests/message-composer.test.tsx
pnpm typecheck
```

Expected: PASS.

**Step 5: Commit**

```bash
git add tests/message-composer.test.tsx app/components/messaging/redesign/message-composer.tsx app/components/messaging/redesign/message-bubble.tsx app/components/messaging/redesign/conversation-sidebar.tsx app/routes/settings/password.tsx
git commit -m "fix(messages): preserve drafts and improve touch accessibility"
```

---

### Task 7: Fix caregiver dashboard global counts without join multiplication

**Files:**
- Create: `tests/dashboard-layout.loader.test.ts`
- Modify: `app/routes/dashboard/layout.tsx`

**Step 1: Write the failing test**

Create `tests/dashboard-layout.loader.test.ts` with a caregiver fixture that has
one thread and two open todos:

```ts
it("does not multiply unread message totals by open todo rows", async () => {
  await seedCaregiverFixture({
    unreadMessages: 3,
    openTodos: 2,
  });

  const result = await loader({
    request: new Request("https://polaris.test/dashboard"),
  } as never);

  expect(result.data.unreadCounts).toEqual({
    messages: 3,
    todos: 2,
  });
});
```

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/dashboard-layout.loader.test.ts
```

Expected: FAIL because the current joined aggregate query multiplies unread
message rows by todo rows.

**Step 3: Replace the mixed aggregate with isolated counts**

In `app/routes/dashboard/layout.tsx`, split the single aggregate into two
queries or subqueries:

```ts
const [messageTotals, todoTotals] = await Promise.all([
  db
    .select({ messages: sql<number>`coalesce(sum(${messageThreads.unreadCountCaregiver}), 0)` })
    .from(patientCaregivers)
    .leftJoin(messageThreads, ...)
    .where(and(eq(patientCaregivers.caregiverId, user.id), eq(patientCaregivers.status, "accepted")))
    .get(),
  db
    .select({ todos: sql<number>`count(${todo.id})` })
    .from(patientCaregivers)
    .leftJoin(todo, ...)
    .where(and(eq(patientCaregivers.caregiverId, user.id), eq(patientCaregivers.status, "accepted")))
    .get(),
]);
```

Keep the loader shape unchanged.

**Step 4: Re-run focused verification**

Run:

```bash
pnpm test tests/dashboard-layout.loader.test.ts
pnpm typecheck
```

Expected: PASS.

**Step 5: Commit**

```bash
git add tests/dashboard-layout.loader.test.ts app/routes/dashboard/layout.tsx
git commit -m "fix(dashboard): correct caregiver global unread counts"
```

---

### Task 8: Add `Vary: Origin` to reflected CORS responses

**Files:**
- Create: `tests/shared-http.cors.test.ts`
- Modify: `workers/shared/http.ts`

**Step 1: Write the failing tests**

Create `tests/shared-http.cors.test.ts`:

```ts
it("adds Vary: Origin when reflecting an allowed origin", () => {
  const response = applyCors(
    new Response("ok"),
    new Request("https://api.test/v1/documents", {
      headers: { origin: "https://app.example.com" },
    }),
    {
      allowOrigins: ["https://app.example.com"],
      allowCredentials: true,
    },
  );

  expect(response.headers.get("access-control-allow-origin")).toBe(
    "https://app.example.com",
  );
  expect(response.headers.get("vary")).toContain("Origin");
});
```

Add a second case ensuring the helper still behaves for `*` origins.

**Step 2: Run the focused test**

Run:

```bash
pnpm test tests/shared-http.cors.test.ts
```

Expected: FAIL because the helper currently omits `Vary`.

**Step 3: Implement the narrow header fix**

In `workers/shared/http.ts`:

```ts
headers.set("access-control-allow-origin", origin);
if (origin !== "*") {
  headers.append("vary", "Origin");
}
```

Preserve the current allowlist and credentials behavior; do not redesign CORS
 in this task.

**Step 4: Re-run focused verification**

Run:

```bash
pnpm test tests/shared-http.cors.test.ts
pnpm typecheck
```

Expected: PASS.

**Step 5: Commit**

```bash
git add tests/shared-http.cors.test.ts workers/shared/http.ts
git commit -m "fix(workers): add vary origin to reflected cors responses"
```

---

### Task 9: Run the combined regression pass and close the review loop

**Files:**
- Modify: `docs/plans/2026-03-08-code-review-remediation.md`

**Step 1: Run the focused suites together**

Run:

```bash
pnpm test tests/stripe.webhook.route.test.ts
pnpm test tests/worker-logger.redaction.test.ts
pnpm test tests/messaging.server.test.ts
pnpm test tests/dashboard-messages.route.test.tsx
pnpm test tests/message-list.test.tsx
pnpm test tests/message-composer.test.tsx
pnpm test tests/dashboard-layout.loader.test.ts
pnpm test tests/shared-http.cors.test.ts
```

Expected: PASS.

**Step 2: Run repo-level safety checks**

Run:

```bash
pnpm typecheck
pnpm check
pnpm test
```

Expected: PASS. If unrelated failures exist, document them without expanding
scope.

**Step 3: Update this plan with actual outcomes**

Append a short execution note to `docs/plans/2026-03-08-code-review-remediation.md`:

```md
## Execution Notes

- Task 1 completed on <date>
- Task 2 completed on <date>
- ...
- Remaining follow-up: none / list here
```

**Step 4: Prepare the handoff summary**

Write a release-style summary covering:

- which findings were fixed
- which tests were added
- whether any follow-up items remain
- whether a migration needs deployment ordering

**Step 5: Commit**

```bash
git add docs/plans/2026-03-08-code-review-remediation.md tests/stripe.webhook.route.test.ts tests/worker-logger.redaction.test.ts tests/messaging.server.test.ts tests/dashboard-messages.route.test.tsx tests/message-list.test.tsx tests/message-composer.test.tsx tests/dashboard-layout.loader.test.ts tests/shared-http.cors.test.ts app/routes/api/stripe.webhook.ts app/lib/services/credits.server.ts app/lib/services/stripe.server.ts app/lib/database/schema.ts drizzle/0016_harden_stripe_webhook_idempotency.sql workers/shared/redaction.ts workers/shared/logger.ts workers/api/index.ts workers/doc/index.ts workers/deep-search/index.ts workers/guideline/index.ts workers/molecular-tumor-board/index.ts workers/notifications/index.ts workers/pdf/index.ts workers/second-opinion/index.ts workers/shared/report-pdf.ts workers/trial-matcher/index.ts app/lib/services/messaging.server.ts app/routes/dashboard/messages.tsx app/components/messaging/redesign/conversation-view.tsx app/components/messaging/redesign/message-list.tsx app/components/messaging/redesign/message-composer.tsx app/components/messaging/redesign/message-bubble.tsx app/components/messaging/redesign/conversation-sidebar.tsx app/routes/settings/password.tsx app/routes/dashboard/layout.tsx workers/shared/http.ts
git commit -m "fix: resolve code review findings across payments messaging and workers"
```


## Execution Notes

- Task 1 completed on 2026-03-09
- Task 2 completed on 2026-03-09
- Task 3 completed on 2026-03-09
- Task 4 completed on 2026-03-09
- Task 5 completed on 2026-03-09
- Task 6 completed on 2026-03-09
- Task 7 completed on 2026-03-09
- Task 8 completed on 2026-03-09
- Task 9 completed on 2026-03-09
- Remaining follow-up: deploy `drizzle/0016_harden_stripe_webhook_idempotency.sql` after confirming production has no duplicate `credit_transactions.stripe_session_id` rows.
