import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  guidelineJobs,
  user,
  userGuidelineSelections,
} from "~/lib/database/schema";
import { chooseAutomaticGuideline } from "~/lib/guidelines/automatic-selection";
import { resolvePatientGuidelineSelection } from "~/lib/services/guideline-selection.server";
import { createTestContext } from "./utils/test-env";

const candidate = (guidelineId: string, confidence: number) => ({
  guidelineId,
  confidence,
  rationale: "Supported by the record",
});
it("requires confidence and a clear lead, including threshold boundaries", () => {
  expect(chooseAutomaticGuideline([candidate("a", 0.85)])).toBe("a");
  expect(chooseAutomaticGuideline([candidate("a", 0.84)])).toBeNull();
  expect(
    chooseAutomaticGuideline([candidate("a", 0.95), candidate("b", 0.9)]),
  ).toBeNull();
  expect(
    chooseAutomaticGuideline([candidate("b", 0.75), candidate("a", 0.85)]),
  ).toBe("a");
  expect(chooseAutomaticGuideline([candidate("a", Number.NaN)])).toBeNull();
  expect(chooseAutomaticGuideline([])).toBeNull();
});

describe("current-evidence guideline selection", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });
  afterAll(() => context.dispose());
  async function fixture(
    result: unknown,
    status = "completed",
    hash = "current",
  ) {
    const id = crypto.randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id,
      name: "Fixture",
      email: `${id}@example.invalid`,
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(guidelineJobs).values({
      id,
      patientId: id,
      type: "recommendation",
      contextHash: hash,
      language: "en",
      status: status as "completed" | "failed" | "queued",
      result: JSON.stringify({ recommendations: result }),
      queuedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    return id;
  }
  it("automatically selects a clear model match without a manual selection row", async () => {
    const id = await fixture([candidate("Breast Cancer", 0.95)]);
    expect(
      await resolvePatientGuidelineSelection(context.db, id, "en", "current"),
    ).toMatchObject({ guidelineId: "Breast Cancer", state: "selected" });
    expect(await context.db.select().from(userGuidelineSelections)).toEqual([]);
  });
  it.each([
    [candidate("Breast Cancer", 0.8)],
    [candidate("Breast Cancer", 0.93), candidate("Colon Cancer", 0.9)],
    [],
  ])(
    "requests review when the model cannot choose clearly: %j",
    async (...candidates) => {
      const id = await fixture(candidates);
      expect(
        await resolvePatientGuidelineSelection(context.db, id, "en", "current"),
      ).toMatchObject({ guidelineId: null, state: "review_required" });
    },
  );
  it("does not use another snapshot or language", async () => {
    const id = await fixture(
      [candidate("Breast Cancer", 1)],
      "completed",
      "old",
    );
    expect(
      (await resolvePatientGuidelineSelection(context.db, id, "en", "current"))
        .guidelineId,
    ).toBeNull();
    expect(
      (await resolvePatientGuidelineSelection(context.db, id, "zh", "old"))
        .guidelineId,
    ).toBeNull();
  });
  it("keeps provider failures separate from clinical uncertainty", async () => {
    const id = await fixture([], "failed");
    expect(
      (await resolvePatientGuidelineSelection(context.db, id, "en", "current"))
        .state,
    ).toBe("unavailable");
  });
  it("does not turn an invalid model score into certainty", async () => {
    const id = await fixture([candidate("Breast Cancer", 1.2)]);
    expect(
      (await resolvePatientGuidelineSelection(context.db, id, "en", "current"))
        .state,
    ).toBe("unavailable");
  });
  it("honors an explicit manual selection", async () => {
    const id = await fixture([candidate("Breast Cancer", 0.95)]);
    await context.db.insert(userGuidelineSelections).values({
      patientId: id,
      selectedGuidelineId: "Colon Cancer",
      updatedAt: new Date(),
    });
    expect(
      (await resolvePatientGuidelineSelection(context.db, id, "en", "current"))
        .guidelineId,
    ).toBe("Colon Cancer");
  });
});
