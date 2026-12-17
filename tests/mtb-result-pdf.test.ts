// @vitest-environment node

import { verifyMtbTierEvidence } from "@workers/molecular-tumor-board/result-assembly";
import { buildMtbResultManifest } from "@workers/molecular-tumor-board/result-manifest";
import { renderPdfWithPdfKit } from "@workers/pdf/utils/pdfkit-renderer";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { expect, it } from "vitest";
import { renderMtbResultMarkdown } from "~/lib/analysis-report/mtb-result-markdown";
import { en } from "~/lib/i18n/locales/en";
import { mtbResultFixture, mtbSource } from "./fixtures/mtb-result";

it("renders structured MTB Markdown through the existing production PDF renderer", async () => {
  const draft = mtbResultFixture();
  const unsupported = "UNSUPPORTED";
  const alteration = draft.alterations[0];
  if (!alteration) throw new Error("Missing fixture alteration");
  alteration.tier = {
    system: "amp_asco_cap",
    level: "I",
    basis: "source_reported",
    rationale: unsupported,
    evidence: [
      {
        sourceRef: "patient:genomics",
        locator: "L1",
        quote: "KRAS G12D — AMP/ASCO/CAP Tier II",
      },
    ],
  };
  alteration.clinicalNotes = [unsupported];
  draft.summary.plainLanguage = unsupported;
  draft.summary.clinicianHeadline = unsupported;
  draft.discussionItems = [
    { id: "risk", question: unsupported, evidence: [], alterationIds: [] },
  ];
  draft.limitations = [unsupported];
  const { result, tierDowngrades } = verifyMtbTierEvidence(draft, {
    ...mtbSource,
    bundle: null,
    groundingStatus: "partial",
  });
  expect(tierDowngrades).toBe(1);
  expect(result.summary.assessmentStatus).toBe("partial");
  expect(result.alterations[0]?.tier.system).toBe("unclassified");
  expect(JSON.stringify(result)).not.toContain(unsupported);
  const manifest = await buildMtbResultManifest(result, {
    promptVersion: 8,
    generatedAt: new Date(),
    inputSnapshotIdentity: mtbSource.sourceDigest,
  });
  expect(JSON.stringify(manifest)).not.toContain(unsupported);
  const markdown = renderMtbResultMarkdown(
    result,
    en.dashboard.molecularTumorBoard.result,
  );
  expect(markdown).not.toContain(unsupported);
  const bytes = await renderPdfWithPdfKit({
    title: "Molecular Tumor Board",
    subtitle: "Synthetic fixture",
    metadata: [],
    notices: [en.dashboard.molecularTumorBoard.result.summary.reviewRequired],
    markdown,
  });
  const pdf = await getDocument({ data: bytes, useSystemFonts: true }).promise;
  const texts: string[] = [];
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      for (const item of content.items)
        if ("str" in item) {
          texts.push(item.str);
          if (item.str.trim()) {
            expect(item.transform[4]).toBeGreaterThanOrEqual(47);
            expect(item.transform[4] + item.width).toBeLessThanOrEqual(552);
          }
        }
    }
    const text = texts.join(" ");
    for (const label of [
      "KRAS",
      "G12D",
      "Actionability tier",
      "Evidence basis",
      "Clinician review required",
      "Questions for your care team",
    ])
      expect(text).toContain(label);
    expect(text).not.toContain(unsupported);
    expect(text).not.toContain("\uFFFD");
  } finally {
    await pdf.destroy();
  }
});
