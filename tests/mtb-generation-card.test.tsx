import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  MtbGenerationCard,
  type MtbSourceCandidate,
} from "~/components/patient/molecular-tumor-board/MtbGenerationCard";

const pathology: MtbSourceCandidate = {
  documentId: "pathology-doc",
  insightId: "pathology-insight",
  sourceJobId: "pathology-insight",
  documentVersion: 2,
  documentChecksum: "pathology-checksum",
  title: "Reviewed pathology",
  documentType: "Pathology",
  uploadedAt: "2026-08-01T00:00:00.000Z",
  updatedAt: "2026-08-02T00:00:00.000Z",
};

const genomics: MtbSourceCandidate = {
  documentId: "genomics-doc",
  insightId: "genomics-insight",
  sourceJobId: "genomics-insight",
  documentVersion: 4,
  documentChecksum: "genomics-checksum",
  title: "Reviewed tumor genomics",
  documentType: "Genomics",
  uploadedAt: "2026-08-03T00:00:00.000Z",
  updatedAt: "2026-08-04T00:00:00.000Z",
};

describe("MtbGenerationCard source binding", () => {
  it("requires explicit source choices and submits their exact trusted refs", () => {
    const onStart = vi.fn();

    render(
      <MtbGenerationCard
        title="Generate report"
        description="Choose sources"
        pathologyTitle="Pathology report"
        pathologyCandidates={[pathology]}
        missingPathologyLabel="Choose pathology"
        genomicsTitle="Genomics report"
        genomicsCandidates={[genomics]}
        missingGenomicsLabel="Choose genomics"
        requirementsHint="Choose both reports."
        openDocumentsHref="/dashboard/documents"
        openDocumentsLabel="Open documents"
        recheckSourcesLabel="Recheck"
        requirementsMet
        isRevalidating={false}
        generateLabel="Generate"
        onStart={onStart}
        isStarting={false}
        startDisabled={false}
        creditCostLabel="10 credits"
        paymentData={null}
        serviceName="Molecular Tumor Board"
        creditsRequired={10}
        onRecheckSources={vi.fn()}
      />,
    );

    const generate = screen.getByRole("button", { name: "Generate" });
    expect((generate as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(
      screen.getByRole("combobox", { name: "Pathology report" }),
      {
        target: {
          value: `${pathology.documentId}:${pathology.insightId}`,
        },
      },
    );
    fireEvent.change(
      screen.getByRole("combobox", { name: "Genomics report" }),
      {
        target: {
          value: `${genomics.documentId}:${genomics.insightId}`,
        },
      },
    );

    expect((generate as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(generate);

    expect(onStart).toHaveBeenCalledWith({ pathology, genomics });
  });
});
