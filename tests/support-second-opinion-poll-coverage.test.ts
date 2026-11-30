import { eq } from "drizzle-orm";
import { type LoaderFunctionArgs, RouterContextProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  guidelineJobs,
  llmJobs,
  patientCaregivers,
  user,
} from "~/lib/database/schema";
import { loader as poll } from "~/routes/api/poll.second-opinion-jobs";
import { loader as observe } from "~/routes/api/poll.support-second-opinion";
import { loader as support } from "~/routes/dashboard/support.patients.$patientId/second-opinion";
import { createTestContext } from "./utils/test-env";

const session = vi.hoisted(() => ({ id: "caregiver" }));
vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: async () => ({ user: { id: session.id } }),
}));
let context: Awaited<ReturnType<typeof createTestContext>>;
const patientId = "test-patient";
const candid = "Synthetic caregiver-only result";
function args(): LoaderFunctionArgs {
  const url = new URL(`https://example.test/?patientId=${patientId}`);
  return {
    request: new Request(url),
    params: { patientId },
    url,
    pattern: "/",
    context: new RouterContextProvider(),
  };
}
beforeEach(async () => {
  context = await createTestContext({ seed: false });
  vi.stubGlobal("__CLOUDFLARE_ENV__", context.env);
  session.id = "caregiver";
  for (const [id, role] of [
    [patientId, "patient"],
    ["other-patient", "patient"],
    ["caregiver", "caregiver_support"],
    ["unlinked", "caregiver_support"],
  ] as const) {
    await context.db.insert(user).values({
      id,
      role,
      name: id,
      email: `${id}@example.test`,
      emailVerified: true,
      preferredLanguage: "en",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
  await context.db.insert(patientCaregivers).values({
    id: "link",
    patientId,
    caregiverId: "caregiver",
    role: "view",
    accessLevel: "view",
    status: "accepted",
    invitedAt: new Date(),
    acceptedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  for (const [id, subject, language] of [
    ["ordinary", patientId, "en"],
    ["candid", patientId, "en"],
    ["spanish", patientId, "es"],
    ["unrelated", "other-patient", "en"],
  ] as const) {
    await context.db.insert(guidelineJobs).values({
      id,
      type: "second-opinion",
      patientId: subject,
      language,
      contextHash: id,
      questionHash: id,
      audience: id === "candid" ? "caregiver" : "patient",
      result: JSON.stringify(
        id === "candid"
          ? { candidAssessment: candid }
          : { summary: "Ordinary" },
      ),
      queuedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
});
afterEach(() => {
  vi.unstubAllGlobals();
  context.dispose();
});
it.each(["false", "true"])(
  "observes both legacy job IDs but only status changes affect the signature (runtime v2 %s)",
  async (flag) => {
    Object.assign(context.env, { LLM_JOB_RUNTIME_V2_SECOND_OPINION: flag });
    const initial = (await support(args())).data;
    expect(initial.canManage).toBe(false);
    const observed = await observe(args());
    expect(observed.headers.get("cache-control")).toContain("no-store");
    expect(await observed.json()).toEqual({ signature: initial.signature });
    expect(initial.jobs.map((job) => job.id).sort()).toEqual([
      "candid",
      "ordinary",
    ]);
    expect(initial.jobs.find((job) => job.id === "candid")?.result).toEqual({
      candidAssessment: candid,
    });
    const response = (await poll(args())).data;
    expect(response).toMatchObject({ hasPendingJobs: true });
    if (!("signature" in response))
      throw new Error("Missing polling signature");
    expect(
      response.signature
        .split("~")
        .map((entry) => entry.split("|")[0])
        .sort(),
    ).toEqual(["candid", "ordinary"]);
    expect(JSON.stringify(response)).not.toContain(candid);
    await context.db
      .update(guidelineJobs)
      .set({ result: JSON.stringify({ candidAssessment: "Revised fixture" }) })
      .where(eq(guidelineJobs.id, "candid"));
    expect((await poll(args())).data).toEqual(response);
    const updated = (await support(args())).data;
    expect(updated.signature).not.toBe(initial.signature);
    expect(await (await observe(args())).json()).toEqual({
      signature: updated.signature,
    });
    expect(
      (await support(args())).data.jobs.find((job) => job.id === "candid")
        ?.result,
    ).toEqual({ candidAssessment: "Revised fixture" });
    await context.db
      .update(guidelineJobs)
      .set({ status: "processing" })
      .where(eq(guidelineJobs.id, "candid"));
    expect((await poll(args())).data).not.toEqual(response);
  },
);
it("denies unlinked caregivers on both observation routes", async () => {
  session.id = "unlinked";
  await expect(support(args())).rejects.toMatchObject({ status: 404 });
  await expect(observe(args())).rejects.toMatchObject({ status: 404 });
  await expect(poll(args())).rejects.toMatchObject({ init: { status: 403 } });
});

it("adds canonical-only work to the poll signature when the reader flag is enabled", async () => {
  const now = new Date();
  await context.db.insert(llmJobs).values({
    id: "canonical-only",
    worker: "second-opinion",
    jobType: "second-opinion",
    patientId,
    payload: JSON.stringify({ language: "en" }),
    availableAt: now,
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  for (const enabled of [false, true]) {
    Object.assign(context.env, {
      LLM_JOB_RUNTIME_V2_SECOND_OPINION: String(enabled),
    });
    const response = (await poll(args())).data;
    if (!("signature" in response))
      throw new Error("Missing polling signature");
    expect(response.signature.includes("canonical-only")).toBe(enabled);
    expect(
      (await support(args())).data.jobs.map((job) => job.id),
    ).not.toContain("canonical-only");
  }
});
