import { currentReportAuthority } from "@workers/notifications/report-delivery-authority";
import { generateAndStorePdf } from "@workers/pdf/generator";
import { composeSecondOpinionMarkdown } from "@workers/pdf/utils/second-opinion-markdown";
import { upsertSecondOpinion } from "@workers/second-opinion/shared";
import {
  createReportPdfQueueMessage,
  type ReportEmailQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { secondOpinionReports, user } from "~/lib/database/schema";
import { fetchSecondOpinionReports } from "~/lib/queries/second-opinion.server";
import { normalizeSecondOpinionPayload } from "~/lib/second-opinion/contract";
import { createFallbackSecondOpinionReport } from "~/lib/second-opinion/report";
import { loader as download } from "~/routes/api/reports.$reportType.$reportId.pdf";
import { createTestContext } from "../utils/test-env";

const patientId = "shared-patient";
const reportId = "shared-opinion";
const reportType = "second-opinion";
const marker = "Restricted assessment";
const shared = "Schedule a follow-up visit";
const now = new Date();
const report = {
  ...createFallbackSecondOpinionReport({
    executiveSummary: "Review records",
    diagnosticCertaintyExplanation: "Limited",
    diagnosticQuality: "Limited",
    treatmentAssessment: "Limited",
    alignmentWithStandards: "Limited",
    candidAssessment: marker,
  }),
  patientActions: [
    {
      action: shared,
      urgency: "routine" as const,
      rationale: "Discuss findings",
    },
  ],
};
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };
let context: Awaited<ReturnType<typeof createTestContext>>;
vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: async () => ({ user: { id: patientId } }),
}));
beforeAll(async () => {
  context = await createTestContext({ seed: false });
  runtime.__CLOUDFLARE_ENV__ = context.env;
  await context.db.insert(user).values({
    id: patientId,
    email: "shared@example.invalid",
    emailVerified: true,
    name: "Demo",
    role: "patient",
    createdAt: now,
    updatedAt: now,
  });
});
afterAll(() => {
  delete runtime.__CLOUDFLARE_ENV__;
  context.dispose();
});

it.each([
  {
    patientActions: [
      {
        action: "You should start treatment.",
        urgency: "routine",
        rationale: "Clarify",
      },
    ],
  },
  {
    patientActions: [
      { action: shared, urgency: "routine", rationale: "Take 10 mg each day." },
    ],
  },
  {
    patientActions: [
      { action: "Stop treatment.", urgency: "routine", rationale: "Clarify" },
    ],
  },
  {
    redFlags: [
      {
        flag: "Clarify",
        severity: "high",
        reasoning: "You must stop treatment.",
      },
    ],
  },
  {
    treatmentReview: {
      ...report.treatmentReview,
      emergingTherapies: [
        {
          therapy: "Option",
          status: "Unclear",
          relevance: "You should switch drugs.",
        },
      ],
    },
  },
])(
  "refuses a restricted directive before storage or rendering",
  async (overrides) => {
    const payload = { ...report, ...overrides };
    expect(normalizeSecondOpinionPayload(payload)).toBeNull();
    expect(
      composeSecondOpinionMarkdown({ report: JSON.stringify(payload) }),
    ).toBe("");
    await expect(
      upsertSecondOpinion(
        { env: context.env } as never,
        {
          patientId,
          executionId: "blocked-opinion",
          guidelineId: "fixture",
          contextHash: "fixture",
          questionHash: "fixture",
          questions: [],
          language: "en",
          payload: payload as typeof report,
          latencyMs: 1,
        },
        { info: vi.fn() } as never,
      ),
    ).rejects.toThrow("Refusing to persist");
    expect(await context.db.select().from(secondOpinionReports)).toHaveLength(
      0,
    );
  },
);

it("uses patient content on the page, in the downloaded PDF and for mail authority; old derivatives never qualify", async () => {
  const oldKey = `reports/${patientId}/second-opinion/${reportId}/presentation-v2.pdf`;
  await context.db.insert(secondOpinionReports).values({
    id: reportId,
    patientId,
    guidelineId: "fixture",
    contextHash: "fixture",
    questionHash: "fixture",
    language: "en",
    report: JSON.stringify(report),
    status: "completed",
    model: "test",
    generatedAt: now,
    createdAt: now,
    updatedAt: now,
    pdfKey: oldKey,
  });
  await context.env.R2.put(oldKey, "Historical bytes");
  const [patient] = await fetchSecondOpinionReports(patientId);
  const [caregiver] = await fetchSecondOpinionReports(patientId, {
    includeCandidAssessment: true,
  });
  expect(patient?.report?.candidAssessment).toBe("");
  expect(patient?.report?.patientActions[0]?.action).toBe(shared);
  expect(patient?.pdfKey).toBe("failed");
  expect(caregiver?.report?.candidAssessment).toBe(marker);
  const email: ReportEmailQueueMessage = {
    version: 1,
    type: "report_email",
    to: "demo@example.invalid",
    reportType,
    reportId,
    patientId,
    pdfR2Key: oldKey,
    requestedBy: patientId,
    traceId: "demo-trace",
    queuedAt: now.getTime(),
  };
  const read = () =>
    download({
      request: new Request("https://example.test/report"),
      params: { reportType, reportId },
      context: { cloudflare: { env: context.env } },
    } as never);
  expect((await read()).status).toBe(410);
  expect(await currentReportAuthority(context.env, email)).toBeNull();
  const { pdfKey } = await generateAndStorePdf(
    context.env,
    createReportPdfQueueMessage({ reportType, reportId, patientId }),
  );
  expect(pdfKey).toBe(oldKey.replace("v2.pdf", "v3.pdf"));
  expect(await currentReportAuthority(context.env, email)).toBeNull();
  expect(
    (await currentReportAuthority(context.env, { ...email, pdfR2Key: pdfKey }))
      ?.record.pdfKey,
  ).toBe(pdfKey);
  // The shared R2 double exposes .readable instead of the production .body.
  const original = context.env.R2.get.bind(context.env.R2);
  const get = vi
    .spyOn(context.env.R2, "get")
    .mockImplementation(async (key) => {
      const object = await original(key);
      if (object)
        Object.assign(object, {
          body: new Response(await object.arrayBuffer()).body,
        });
      return object;
    });
  const response = await read();
  get.mockRestore();
  expect(response.status).toBe(200);
  const pdf = await getDocument({
    data: await response.arrayBuffer(),
    useSystemFonts: true,
  }).promise;
  const lines: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    for (const item of content.items) if ("str" in item) lines.push(item.str);
  }
  await pdf.destroy();
  const text = lines.join(" ").replace(/\s+/gu, " ");
  expect(text).toContain(shared);
  expect(text).not.toContain(marker);
  await context.db
    .update(secondOpinionReports)
    .set({ pdfKey: pdfKey.replace(reportId, "other-opinion") })
    .where(eq(secondOpinionReports.id, reportId));
  expect((await read()).status).toBe(410);
});
