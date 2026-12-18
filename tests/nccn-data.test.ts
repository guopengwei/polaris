import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  getNccnGuideline,
  getNccnGuidelineReferenceSectionGroups,
  listNccnGuidelines,
  NCCN_GUIDELINE_IDS,
  resolveCanonicalNccnGuidelineId,
  resolveGuidelinePromptContext,
} from "~/lib/guidelines/nccn-data.server";

describe("NCCN guideline catalog", () => {
  it("keeps the static catalog in sync with the markdown directory", () => {
    const fileIds = readdirSync("config/NCCN")
      .filter((fileName) => fileName.endsWith(".md"))
      .map((fileName) => fileName.replace(/\.md$/, ""))
      .sort((left, right) => left.localeCompare(right));

    expect(NCCN_GUIDELINE_IDS).toEqual(fileIds);
  });

  it("loads the current markdown files and parses source metadata", () => {
    const summaries = listNccnGuidelines();

    expect(summaries.map((guideline) => guideline.id)).toContain(
      "Pancreatic Adenocarcinoma",
    );
    expect(summaries.map((guideline) => guideline.id)).not.toContain(
      "Pancreatic Cancer",
    );

    const pancreatic = getNccnGuideline("Pancreatic Adenocarcinoma");
    expect(pancreatic?.title).toBe("Pancreatic Adenocarcinoma");
    expect(pancreatic?.version).toBe("2.2026");
    expect(pancreatic?.updatedAt).toBe("April 22, 2026");
    expect(pancreatic?.sections.diseaseScope?.heading).toBe("Disease Scope");
    expect(pancreatic?.sections.treatment?.heading).toBe(
      "Primary Treatment Pathways",
    );
    expect(
      pancreatic?.referenceSections.map((section) => section.heading),
    ).toEqual(
      expect.arrayContaining([
        "Disease Scope",
        "Staging and Resectability",
        "Biomarkers, Germline Testing, and Molecular Profiling",
        "Primary Treatment Pathways",
      ]),
    );
  });

  it("normalizes alternate source date separators", () => {
    const tCell = getNccnGuideline("T-Cell Lymphomas");
    expect(tCell?.version).toBe("2.2026");
    expect(tCell?.updatedAt).toBe("February 13, 2026");
  });

  it("resolves old stage-specific identifiers to the new broad guideline IDs", () => {
    expect(resolveCanonicalNccnGuidelineId("Pancreatic Cancer")).toBe(
      "Pancreatic Adenocarcinoma",
    );
    expect(
      resolveCanonicalNccnGuidelineId(
        "Non-Small Cell Lung Cancer - Metastatic",
      ),
    ).toBe("Non-Small Cell Lung Cancer");
    expect(
      resolveCanonicalNccnGuidelineId("Breast Cancer Invasive Breast Cancer"),
    ).toBe("Breast Cancer");
  });

  it("treats inherited object names in a condition label as unknown", () => {
    expect(resolveCanonicalNccnGuidelineId("constructor")).toBeNull();
    expect(resolveCanonicalNccnGuidelineId("__proto__")).toBeNull();
  });

  it("builds prompt context from clinician guideline sections", () => {
    const context = resolveGuidelinePromptContext("Pancreatic Cancer", 12_000);

    expect(context).toContain(
      "# NCCN Guideline Reference: Pancreatic Adenocarcinoma",
    );
    expect(context).toContain("Version details: Version 2.2026");
    expect(context).toContain("## Disease Scope");
    expect(context).toContain("## Primary Treatment Pathways");
    expect(context).not.toContain("## Full Guideline Markdown");
  });
});

describe("getNccnGuidelineReferenceSectionGroups", () => {
  it("returns compact sections for rendering reference cards", () => {
    const pancreatic = getNccnGuideline("Pancreatic Adenocarcinoma");
    expect(pancreatic).not.toBeNull();
    if (!pancreatic) return;

    const groups = getNccnGuidelineReferenceSectionGroups(pancreatic);
    expect(groups.map((group) => group.heading)).toEqual(
      expect.arrayContaining([
        "Disease Scope",
        "Staging and Resectability",
        "Primary Treatment Pathways",
      ]),
    );
  });
});
