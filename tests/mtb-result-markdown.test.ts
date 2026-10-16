import { describe, expect, it } from "vitest";
import { renderMtbResultMarkdown } from "~/lib/analysis-report/mtb-result-markdown";
import { en } from "~/lib/i18n/locales/en";
import { mtbResultFixture } from "./fixtures/mtb-result";

it("renders the structured export with safety, evidence and a plain trial pointer", () => {
  const markdown = renderMtbResultMarkdown(
    mtbResultFixture(),
    en.dashboard.molecularTumorBoard.result,
  );
  for (const text of [
    "## Summary",
    "## Key biomarkers",
    "## Molecular alterations",
    "Evidence basis",
    "## Data gaps and conflicts",
    "## Questions",
    "Clinician review required",
    "Genomics report",
    "## Limitations",
    "## References",
  ])
    expect(markdown).toContain(text);
  expect(markdown).not.toContain("## Clinical Trials");
  expect(markdown).toContain("dedicated trial");
});
describe("Markdown data escaping", () => {
  it("prevents source content from creating sections, table columns or links", () => {
    const r = mtbResultFixture();
    r.alterations[0]!.alteration =
      "x | y\n## Fake [link](javascript:bad) <script>";
    const markdown = renderMtbResultMarkdown(
      r,
      en.dashboard.molecularTumorBoard.result,
    );
    expect(markdown).toContain("x \\| y");
    expect(markdown).not.toContain("\n## Fake");
    expect(markdown).not.toContain("<script>");
  });
});
