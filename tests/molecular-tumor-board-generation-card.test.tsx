import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MtbGenerationCard } from "~/components/patient/molecular-tumor-board/MtbGenerationCard";
import { MtbReportStatusPlaceholder } from "~/components/patient/molecular-tumor-board/MtbReportStatusPlaceholder";
import { render } from "./utils/render";

describe("MtbGenerationCard", () => {
  it("shows a combined report as both detected requirements and enables generation", () => {
    const combinedSource = {
      title: "Combined pathology and genomics report",
      documentType: "Medical Record",
    };

    render(
      <MtbGenerationCard
        title="Generate report"
        description="Review the detected sources."
        pathologyTitle="Pathology report"
        pathologySource={combinedSource}
        missingPathologyLabel="Missing pathology"
        genomicsTitle="Genomics report"
        genomicsSource={combinedSource}
        missingGenomicsLabel="Missing genomics"
        requirementsHint="Upload both reports."
        openDocumentsHref="/documents"
        openDocumentsLabel="Open documents"
        recheckSourcesLabel="Recheck sources"
        requirementsMet
        isRevalidating={false}
        generateLabel="Generate"
        onStart={vi.fn()}
        isStarting={false}
        startDisabled={false}
        creditCostLabel="10 credits"
        paymentData={null}
        serviceName="Molecular Tumor Board"
        creditsRequired={10}
        onRecheckSources={vi.fn()}
      />,
    );

    expect(screen.getByText("Pathology report")).toBeTruthy();
    expect(screen.getByText("Genomics report")).toBeTruthy();
    expect(
      screen.getAllByText("Combined pathology and genomics report"),
    ).toHaveLength(2);
    expect(screen.queryByText("Missing pathology")).toBeNull();
    expect(screen.queryByText("Missing genomics")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Generate" }).hasAttribute("disabled"),
    ).toBe(false);
  });
});

describe("MtbReportStatusPlaceholder", () => {
  it("announces processing status without relying on animation", () => {
    render(
      <MtbReportStatusPlaceholder
        status="processing"
        processingHint="Generating the molecular tumor board report."
        queuedHint="Queued."
        failedHint="Generation failed."
        emptyReportHint="No report."
        retryLabel="Retry"
        isRetrying={false}
        onRetry={vi.fn()}
      />,
    );

    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toContain(
      "Generating the molecular tumor board report.",
    );
  });

  it("hides retry when the viewer cannot run advanced analysis", () => {
    render(
      <MtbReportStatusPlaceholder
        status="failed"
        processingHint="Generating."
        queuedHint="Queued."
        failedHint="Generation failed."
        emptyReportHint="No report."
        retryLabel="Retry"
        isRetrying={false}
      />,
    );

    expect(screen.getByText("Generation failed.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });
});
