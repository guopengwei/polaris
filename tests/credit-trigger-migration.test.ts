import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  creditBalances,
  creditTransactions,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

describe("trigger_v1 credit ledger migration", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let userId: string;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  beforeEach(async () => {
    await context.db.delete(creditTransactions).run();
    await context.db.delete(creditBalances).run();
    await context.db.delete(user).run();
    userId = randomUUID();
    const now = new Date("2026-08-14T00:00:00.000Z");
    await context.db.insert(user).values({
      id: userId,
      name: "Trigger Wallet",
      email: `${userId}@example.com`,
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(creditBalances).values({
      userId,
      balance: 0,
      reservedBalance: 0,
      lifetimePurchased: 0,
      lifetimeUsed: 0,
      freeTrialUsed: 0,
      createdAt: now,
      updatedAt: now,
    });
  });

  afterAll(() => context.dispose());

  async function insertMutation(input: {
    id: string;
    type: string;
    amount: number;
    balanceAfter: number;
    sourceId?: string;
    mode?: "legacy" | "trigger_v1";
  }) {
    return context.env.DB.prepare(`
      insert into credit_transactions (
        id, user_id, type, amount, balance_after, metadata, mutation_mode,
        source_transaction_id, created_at
      ) values (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
      .bind(
        input.id,
        userId,
        input.type,
        input.amount,
        input.balanceAfter,
        JSON.stringify({ freeTrialLimit: 200 }),
        input.mode ?? "trigger_v1",
        input.sourceId ?? null,
        1786665600,
      )
      .run();
  }

  async function wallet() {
    return context.db.query.creditBalances.findFirst();
  }

  it("leaves legacy rows compatible without applying wallet mutations", async () => {
    await insertMutation({
      id: "legacy-purchase",
      type: "purchase",
      amount: 5,
      balanceAfter: 5,
      mode: "legacy",
    });
    expect(await wallet()).toMatchObject({ balance: 0, lifetimePurchased: 0 });
  });

  it("applies purchase, adjustment, reservation, usage, release, and refund", async () => {
    await insertMutation({
      id: "purchase",
      type: "purchase",
      amount: 10,
      balanceAfter: 10,
    });
    await insertMutation({
      id: "adjust",
      type: "adjustment",
      amount: -3,
      balanceAfter: 7,
    });
    await insertMutation({
      id: "reserve",
      type: "reservation",
      amount: -4,
      balanceAfter: 3,
    });
    await insertMutation({
      id: "usage",
      type: "usage",
      amount: -4,
      balanceAfter: 3,
      sourceId: "reserve",
    });
    await insertMutation({
      id: "release",
      type: "release",
      amount: 0,
      balanceAfter: 3,
      sourceId: "reserve",
    });
    await insertMutation({
      id: "reserve-refund",
      type: "reservation",
      amount: -2,
      balanceAfter: 1,
    });
    await insertMutation({
      id: "refund",
      type: "refund",
      amount: 2,
      balanceAfter: 3,
      sourceId: "reserve-refund",
    });
    expect(await wallet()).toMatchObject({
      balance: 3,
      reservedBalance: 0,
      lifetimePurchased: 10,
      lifetimeUsed: 4,
    });
  });

  it("applies and refunds free-trial usage", async () => {
    await insertMutation({
      id: "trial",
      type: "free_trial",
      amount: -5,
      balanceAfter: 0,
    });
    await insertMutation({
      id: "trial-refund",
      type: "refund",
      amount: 5,
      balanceAfter: 0,
      sourceId: "trial",
    });
    expect(await wallet()).toMatchObject({ freeTrialUsed: 0, balance: 0 });
  });

  it("rejects insufficient, unlinked, and inconsistent mutations atomically", async () => {
    await expect(
      insertMutation({
        id: "too-large",
        type: "reservation",
        amount: -1,
        balanceAfter: -1,
      }),
    ).rejects.toThrow("credit_balance_insufficient");
    await expect(
      insertMutation({
        id: "unlinked",
        type: "usage",
        amount: -1,
        balanceAfter: 0,
        sourceId: "missing",
      }),
    ).rejects.toThrow("credit_source_invalid");
    await expect(
      insertMutation({
        id: "inconsistent",
        type: "purchase",
        amount: 5,
        balanceAfter: 4,
      }),
    ).rejects.toThrow("credit_balance_after_inconsistent");
    expect(await wallet()).toMatchObject({
      balance: 0,
      reservedBalance: 0,
      lifetimePurchased: 0,
      lifetimeUsed: 0,
      freeTrialUsed: 0,
    });
    expect(await context.db.select().from(creditTransactions)).toEqual([]);
  });
});
