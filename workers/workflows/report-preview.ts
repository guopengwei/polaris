// Offline contract rehearsal only. No binding, HTTP endpoint, publication,
// model call, audience selection by an end user or authorization to distribute.

import { type Actor, CareError } from "~/lib/v2/care.server";
import {
  checkBoard,
  checkChart,
  checkEducation,
  checkGuideline,
  checkOpinion,
  checkTrialRows,
  discussionLanguage,
} from "~/lib/v2/qualification.server";
import type { BoardPackage } from "~/lib/v2/report-sources.server";
import { type TrialPacket, trialFindings } from "~/lib/v2/trial.server";
import { openTrialReview } from "~/lib/v2/trial-history.server";
import { renderPdfWithPdfKit } from "../pdf/utils/pdfkit-renderer";
import { literalExcerpt } from "./excerpt";

type Audience = "patient" | "professional";
type Review = { frame: Parameters<typeof checkChart>[0] } & (
  | { family: "guideline"; text: string; version: string; selected: string }
  | {
      family: "trial";
      registry: Parameters<typeof checkTrialRows>[1];
      requested: string;
      packet?: TrialPacket;
    }
  | { family: "opinion"; audience: Audience }
  | { family: "board"; audience: Audience; digest: string }
  | { family: "education" | "chart" }
);
type Sources = BoardPackage["pathology"][];
// Structured-cloned source data cannot supply a Markdown section.
class Section {
  constructor(
    readonly heading:
      | "Review history"
      | `${"Inclusion" | "Exclusion"} criterion ${number}`,
    readonly text: string,
  ) {}
}
type Line = string | Section;

async function project(sources: Sources, job: Review): Promise<Line[]> {
  const [first, second] = sources;
  if (
    !first ||
    (job.family === "trial"
      ? sources.length > 12
      : sources.length !== (job.family === "board" ? 2 : 1))
  )
    throw new Error("Incomplete report package");
  switch (job.family) {
    case "guideline": {
      const report = checkGuideline(
        job.frame,
        { patient: first.quote, text: job.text, version: job.version },
        job.selected,
      );
      // Show only the exact quotations, never model-authored conclusions.
      const findings = report.evidenceAssessment?.findings;
      if (!findings?.length) throw new Error("Missing evidence");
      return [
        "Guideline version " + job.selected,
        "Inherited risk unknown",
        ...findings.flatMap((f) => [
          ...f.guidelineSections,
          ...(f.sourceExcerpts ?? []).map((e) => e.sourceRef + " / " + e.quote),
        ]),
      ];
    }
    case "trial": {
      const evaluated = job.packet
        ? await trialFindings(job.packet, job.registry, sources)
        : null;
      const rows = checkTrialRows(
        job.frame,
        job.registry,
        sources,
        evaluated?.proof,
      );
      return [
        "Screening discussion only. Eligibility and site availability unknown.",
        evaluated?.proximity ?? "Recruiting site proximity unknown.",
        ...rows.flatMap<Line>((r, index) => [
          new Section(
            `${r.kind === "inclusion" ? "Inclusion" : "Exclusion"} criterion ${index + 1}`,
            r.text,
          ),
          "Registry " + r.registry + " / " + r.criterionId,
          "Criterion status " + r.state.replaceAll("_", " "),
          ...(r.outlook === "conflict"
            ? ["Verified Conflict in this synthetic criterion."]
            : []),
          ...r.citations.map((id) => {
            const source = sources.find((s) => s.decision === id);
            if (!source) throw new Error("Missing citation");
            return (
              "Source " +
              (sources.indexOf(source) + 1) +
              " / " +
              source.reportDate +
              " / " +
              source.quote
            );
          }),
        ]),
      ];
    }
    case "opinion": {
      const report = checkOpinion(job.frame, sources, job.audience);
      if (!report) throw new Error("Incomplete review");
      return [
        "Partial record review",
        report.executiveSummary,
        ...(report.candidAssessment ? [report.candidAssessment] : []),
      ];
    }
    case "board": {
      if (!second) throw new Error("Missing genomics");
      const result = await checkBoard(
        job.frame,
        { pathology: first, genomics: second },
        job.digest,
      );
      const lines = [
        "Partial record review",
        result.summary.plainLanguage,
        ...result.limitations,
      ];
      if (job.audience === "patient") return lines;
      if (job.audience !== "professional") throw new Error("Unknown audience");
      return [
        ...lines,
        ...[...result.alterations, ...result.biomarkers].flatMap((row) =>
          row.evidence
            .filter((e) => e.factId)
            .map((e) =>
              [
                e.sourceRef,
                e.locator,
                "gene" in row
                  ? [row.gene, row.alteration].join(" ")
                  : row.key + " / " + row.value,
              ].join(" / "),
            ),
        ),
      ];
    }
    case "education": {
      const result = await checkEducation(job.frame, sources);
      return result.sections.flatMap((s) => [
        s.id,
        ...(s.entries.length
          ? s.entries.map((e) => e.quote)
          : ["Not assessed"]),
      ]);
    }
    case "chart": {
      const result = checkChart(job.frame, sources);
      return ["Draft for clinical review", ...result.rows.map((r) => r.quote)];
    }
    default:
      throw new Error("Unknown report family");
  }
}

export async function previewReport(sources: Sources, input: Review) {
  const job = structuredClone(input);
  const lines = await project(structuredClone(sources), job);
  const language = discussionLanguage(
    job.family === "trial" ? job.requested : "en",
  );
  return render(job.family, language, lines);
}

async function render(
  family: Review["family"],
  language: ReturnType<typeof discussionLanguage>,
  lines: Line[],
) {
  if (language.reason)
    lines.push(
      "English fallback. Requested language " + language.requested + ".",
    );
  const pdf = await renderPdfWithPdfKit({
    title:
      family === "trial" ? "Trial discussion" : "Synthetic review / " + family,
    subtitle: "Synthetic example. Clinical review required.",
    metadata: [],
    language: language.effective,
    // Only fixed section labels enter Markdown. All source content stays literal.
    markdown: lines
      .map((line) =>
        line instanceof Section
          ? "## " + line.heading + "\n\n" + literalExcerpt(line.text)
          : literalExcerpt(line),
      )
      .join("\n\n"),
  });
  return {
    lines: lines.flatMap((line) =>
      line instanceof Section ? [line.heading, line.text] : [line],
    ),
    language,
    pdf,
  };
}

// This projection is re-derived from the immutable offline package and
// append-only decisions. A rendered file is never an authorization token.
export async function trialDiscussion(
  db: D1Database,
  bucket: R2Bucket,
  actor: Actor,
  caseId: string,
  review: string,
) {
  const read = () => openTrialReview(db, bucket, actor, caseId, review);
  const before = await read();
  const lines = await project(before.sources, before.job);
  const actions = {
    discuss: "Discuss with team",
    defer: "Defer",
    "request-evidence": "Request evidence",
  };
  const reasons = {
    "missing-evidence": "Missing evidence",
    "site-unconfirmed": "Site status unconfirmed",
    "review-needed": "Review needed",
  };
  if (before.history.length)
    lines.push(
      new Section(
        "Review history",
        "These decisions leave the original findings unchanged.",
      ),
    );
  for (const event of before.history) {
    lines.push(
      new Date(event.recorded * 1000)
        .toISOString()
        .slice(0, 19)
        .replace("T", " ") +
        " UTC / " +
        actions[event.code] +
        " / " +
        reasons[event.reason],
    );
  }
  const output = await render("trial", before.language, lines);
  const after = await read();
  if (
    before.digest !== after.digest ||
    JSON.stringify(before.history) !== JSON.stringify(after.history)
  )
    throw new CareError(409);
  return output;
}
