import { Buffer } from "node:buffer";
import { renderToBuffer } from "@react-pdf/renderer";
import { DeepSearchReportTemplate } from "@workers/pdf/templates/deep-search-report";
import { GuidelineReportTemplate } from "@workers/pdf/templates/guideline-report";
import { MtbReportTemplate } from "@workers/pdf/templates/mtb-report";
import { SecondOpinionReportTemplate } from "@workers/pdf/templates/second-opinion-report";
import { TrialSearchReportTemplate } from "@workers/pdf/templates/trial-search-report";
import type { LoadedReportData } from "@workers/pdf/types";
import React from "react";
import { describe, expect, it } from "vitest";

function baseData(
  reportType: LoadedReportData["reportType"],
): LoadedReportData {
  return {
    reportType,
    reportId: `${reportType}-report-id`,
    patientId: "patient-id",
    language: "en",
    title: `${reportType} title`,
    markdown:
      "# Summary\n\nThis is a test paragraph.\n\n- item one\n- item two",
    matchCount: reportType === "trial-search" ? 2 : undefined,
    contextHash: reportType === "trial-search" ? "ctx-hash" : undefined,
  };
}

async function renderTemplate(element: React.ReactElement) {
  return renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
}

describe("pdf templates", () => {
  it("renders guideline template", async () => {
    const output = await renderTemplate(
      React.createElement(GuidelineReportTemplate, {
        data: baseData("guideline"),
      }),
    );
    expect(output).toBeInstanceOf(Buffer);
    expect(output.length).toBeGreaterThan(100);
  });

  it("renders second-opinion template", async () => {
    const output = await renderTemplate(
      React.createElement(SecondOpinionReportTemplate, {
        data: baseData("second-opinion"),
      }),
    );
    expect(output).toBeInstanceOf(Buffer);
    expect(output.length).toBeGreaterThan(100);
  });

  it("renders deep-search template", async () => {
    const output = await renderTemplate(
      React.createElement(DeepSearchReportTemplate, {
        data: baseData("deep-search"),
      }),
    );
    expect(output).toBeInstanceOf(Buffer);
    expect(output.length).toBeGreaterThan(100);
  });

  it("renders mtb template", async () => {
    const output = await renderTemplate(
      React.createElement(MtbReportTemplate, {
        data: baseData("mtb"),
      }),
    );
    expect(output).toBeInstanceOf(Buffer);
    expect(output.length).toBeGreaterThan(100);
  });

  it("renders trial-search template", async () => {
    const output = await renderTemplate(
      React.createElement(TrialSearchReportTemplate, {
        data: baseData("trial-search"),
      }),
    );
    expect(output).toBeInstanceOf(Buffer);
    expect(output.length).toBeGreaterThan(100);
  });
});
