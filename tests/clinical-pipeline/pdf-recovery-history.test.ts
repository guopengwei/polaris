import { randomUUID } from "node:crypto";
import { loadReportData } from "@workers/pdf/data-loaders";
import { resolvePdfPresentation } from "@workers/pdf/utils/localization";
import { renderPdfWithPdfKit } from "@workers/pdf/utils/pdfkit-renderer";
import {
  createReportPdfQueueMessage,
  type ReportPdfQueueMessage,
} from "@workers/shared/queues";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  llmJobs,
  molecularTumorBoardReports,
  patientContextSnapshots,
  secondOpinionReports,
  trialMatchingJobs,
  user,
} from "~/lib/database/schema";
import { createFallbackSecondOpinionReport } from "~/lib/second-opinion/report";
import {
  reportPdfFingerprint,
  reportPdfIssueId,
} from "~/lib/services/patient-report-actions-read.server";
import { retryReportPdf } from "~/lib/services/patient-report-recovery.server";
import { loadReportArtifact } from "~/lib/services/report-artifact.server";
import { getReportIndex } from "~/lib/services/report-index.server";
import { resolveReportPdfRecord } from "~/lib/services/report-pdf.server";
import { educationFixture } from "../utils/education-fixtures";
import { createTestContext } from "../utils/test-env";

vi.mock("~/lib/services/patient-workspace-access-request.server", () => ({
  requirePatientWorkspaceCapability: vi.fn(async () => ({})),
}));

let context: Awaited<ReturnType<typeof createTestContext>>;
const patientId = "pdf-audit-patient";
const now = new Date();
beforeAll(async () => {
  context = await createTestContext({ seed: false });
  (
    globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
  ).__CLOUDFLARE_ENV__ = context.env;
  await context.db.insert(user).values({
    id: patientId,
    email: "pdf-audit@example.test",
    name: "Synthetic",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(patientContextSnapshots).values({
    id: "pdf-snapshot",
    patientId,
    snapshotLevel: "full",
    inputHash: "pdf-snapshot-hash",
    summary: "Synthetic",
    documentCount: 0,
    generatedAt: now,
    lastAccessedAt: now,
    createdAt: now,
  });
});
afterAll(() => {
  delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
    .__CLOUDFLARE_ENV__;
  context.dispose();
});

async function seed(
  family:
    | "guideline"
    | "second-opinion"
    | "deep-search"
    | "trial-search"
    | "mtb",
  marker: string,
  language = "es",
) {
  const id = randomUUID();
  if (family === "guideline")
    await context.db.insert(guidelineAnalysisRuns).values({
      id,
      patientId,
      guidelineId: "test-guideline",
      snapshotId: "pdf-snapshot",
      contextHash: id,
      language,
      analysis: marker,
      status: "completed",
      model: "test",
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
      pdfKey: "failed",
    });
  if (family === "second-opinion")
    await context.db.insert(secondOpinionReports).values({
      id,
      patientId,
      guidelineId: "test-guideline",
      contextHash: id,
      questionHash: id,
      language,
      report: JSON.stringify(
        createFallbackSecondOpinionReport({
          executiveSummary: marker,
          diagnosticCertaintyExplanation: "Limited",
          diagnosticQuality: "Limited",
          treatmentAssessment: "Limited",
          alignmentWithStandards: "Limited",
          candidAssessment: "Private assessment",
        }),
      ),
      status: "completed",
      model: "test",
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
      pdfKey: "failed",
    });
  if (family === "deep-search")
    await context.db.insert(deepSearchReports).values({
      id,
      patientId,
      userQuery: "Synthetic",
      fullReport: marker,
      metadata: JSON.stringify({ language }),
      status: "completed",
      totalRounds: 1,
      currentRound: 1,
      citationCount: 0,
      model: "test",
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
      pdfKey: "failed",
    });
  if (family === "trial-search")
    await context.db.insert(trialMatchingJobs).values({
      id,
      patientId,
      requestedBy: patientId,
      contextHash: id,
      language,
      status: "completed",
      matchCount: 0,
      createdAt: now,
      updatedAt: now,
      completedAt: now,
    });
  if (family === "mtb")
    await context.db.insert(molecularTumorBoardReports).values({
      id,
      patientId,
      pathologyDocumentId: "synthetic-pathology",
      genomicsDocumentId: "synthetic-genomics",
      agent: "test",
      inputHash: id,
      language,
      reportMarkdown: marker,
      metadata: JSON.stringify({ groundingStatus: "partial" }),
      status: "completed",
      completedAt: now,
      createdAt: now,
      updatedAt: now,
      pdfKey: "failed",
    });
  return id;
}

describe("immutable report destinations", () => {
  it.each([
    "guideline",
    "second-opinion",
    "deep-search",
    "trial-search",
    "mtb",
  ] as const)(
    "opens the exact historical %s source in patient and support scopes",
    async (family) => {
      const older = await seed(family, `OLDER-${family}`);
      await seed(family, `NEWER-${family}`);
      for (const scope of ["patient", "support"] as const) {
        const index = await getReportIndex({
          patientIds: [patientId],
          scope,
          pageSize: 50,
        });
        const artifact = index.artifacts.find(
          (row) => row.artifactId === older,
        );
        expect(artifact?.destination).toContain(`/reports/${family}/${older}`);
        const selected = await loadReportArtifact({
          request: new Request(`https://example.test${artifact?.destination}`),
          patientId,
          reportType: family,
          reportId: older,
        });
        expect(selected.record.reportId).toBe(older);
        expect(selected.report?.reportId).toBe(older);
        if (family !== "trial-search")
          expect(selected.report?.markdown).toContain(`OLDER-${family}`);
        expect(selected.report?.markdown).not.toContain(`NEWER-${family}`);
        expect(selected.report?.markdown).not.toContain("Private assessment");
        await expect(
          loadReportArtifact({
            request: new Request("https://example.test"),
            patientId: "different-patient",
            reportType: family,
            reportId: older,
          }),
        ).rejects.toMatchObject({ status: 404 });
      }
    },
  );
});

describe("free PDF recovery language", () => {
  it.each(["deep-search", "trial-search", "patient-education"] as const)(
    "uses durable Spanish source language after the actual %s recovery command",
    async (family) => {
      const id =
        family === "patient-education"
          ? randomUUID()
          : await seed(family, "Texto clínico original", "es");
      if (family === "patient-education") {
        const education = await educationFixture(
          context.env.R2,
          patientId,
          id,
          { language: "es", markdown: "Texto clínico original" },
        );
        await context.db.insert(llmJobs).values({
          id,
          worker: "pro-reports",
          jobType: "patient_education",
          patientId,
          status: "completed",
          ...education,
          pdfKey: "failed",
          availableAt: now,
          queuedAt: now,
          createdAt: now,
          updatedAt: now,
        });
      }
      const record = await resolveReportPdfRecord({
        reportType: family,
        reportId: id,
      });
      if (!record) throw new Error("Missing fixture");
      await retryReportPdf({
        patientId,
        actorId: patientId,
        issueId: reportPdfIssueId(record),
        expectedRevision: Math.floor(Date.parse(record.updatedAt ?? "") / 1000),
        sourceFingerprint: await reportPdfFingerprint(record),
        idempotencyKey: randomUUID(),
      });
      const message = context.queues.pdf
        .drain()
        .at(-1) as ReportPdfQueueMessage;
      expect(message.reportId).toBe(id);
      const loaded = await loadReportData(context.env, message);
      expect(loaded.language).toBe("es");
      expect(resolvePdfPresentation(loaded).medicalDisclaimer.label).toContain(
        "MÉDICA",
      );
      const presentation = resolvePdfPresentation(loaded);
      const document = await getDocument({
        data: await renderPdfWithPdfKit({ ...loaded, ...presentation }),
        useSystemFonts: true,
      }).promise;
      let text = "";
      for (let page = 1; page <= document.numPages; page += 1) {
        const content = await (await document.getPage(page)).getTextContent();
        text += content.items
          .map((item) => ("str" in item ? item.str : ""))
          .join(" ");
      }
      await document.destroy();
      expect(text).toContain("MÉDICA");
      expect(text).toContain("REQUIERE REVISIÓN CLÍNICA");
    },
  );
  it("labels durable unsupported-language fallback rather than silently relabeling it", async () => {
    const id = await seed("deep-search", "Original artifact", "xx");
    const loaded = await loadReportData(
      context.env,
      createReportPdfQueueMessage({
        reportType: "deep-search",
        reportId: id,
        patientId,
      }),
    );
    expect(loaded.requestedLanguage).toBe("xx");
    expect(loaded.fallbackReason).toBe("unsupported_locale");
    expect(loaded.notices).toHaveLength(2);
  });
});
