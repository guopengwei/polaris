import type { TranslationDictionary } from "~/lib/i18n/types";
import type { MtbResult, MtbTier } from "./mtb-result";

export type MtbResultLabels =
  TranslationDictionary["dashboard"]["molecularTumorBoard"]["result"];
export const MTB_TIER_SYSTEM_LABELS = {
  amp_asco_cap: "AMP/ASCO/CAP",
  escat: "ESCAT",
  oncokb: "OncoKB",
  lab_other: "Lab",
  unclassified: "",
} as const;
export function mtbTierLabel(tier: MtbTier, labels: MtbResultLabels) {
  return tier.system === "unclassified"
    ? labels.tier.unclassified
    : `${MTB_TIER_SYSTEM_LABELS[tier.system]} ${tier.level}`;
}
export function mtbTierBasis(tier: MtbTier, labels: MtbResultLabels) {
  return tier.basis === "source_reported"
    ? labels.tier.sourceReported
    : tier.basis === "external_evidence"
      ? labels.tier.externalEvidence
      : labels.tier.unclassified;
}
// Model/source strings are data, never Markdown structure or embedded HTML.
export function escapeMtbMarkdown(value: string) {
  return value
    .replace(/\r?\n/g, " ")
    .replace(/([\\`*_{}[\]()#+.!|<>~-])/g, "\\$1");
}
export function renderMtbReferences(result: MtbResult) {
  return result.references
    .map(
      (r, i) =>
        `${i + 1}. ${escapeMtbMarkdown(r.title)}${r.url ? ` — ${r.url.replace(/[()<>\s]/g, (c) => encodeURIComponent(c))}` : ""}`,
    )
    .join("\n");
}
export function renderMtbResultMarkdown(
  result: MtbResult,
  labels: MtbResultLabels,
): string {
  const e = escapeMtbMarkdown;
  const list = (items: string[]) =>
    items.length
      ? items.map((s) => `- ${e(s)}`).join("\n")
      : e(labels.markdown.noFindings);
  const evidence = (items: MtbResult["alterations"][number]["evidence"]) =>
    items
      .map(
        (item) =>
          `${result.references.find((r) => r.id === item.sourceRef)?.title ?? labels.markdown.unavailable} · ${item.locator}${item.quote ? `: “${item.quote}”` : ""}`,
      )
      .join("; ");
  return [
    `## ${labels.summary.title}`,
    e(result.summary.plainLanguage),
    e(result.summary.clinicianHeadline),
    `${e(labels.summary[result.summary.assessmentStatus])} · ${e(labels.summary.reviewRequired)}`,
    list(
      [
        Object.values(result.tumorContext).filter(Boolean).join(" · "),
        `${labels.markdown.specimen}: ${Object.values(result.specimen).filter(Boolean).join(" · ") || labels.markdown.unavailable}`,
        `${labels.markdown.assay}: ${result.assay.platform ?? labels.markdown.unavailable}`,
      ].filter(Boolean),
    ),
    `## ${labels.biomarkers.title}`,
    list(
      result.biomarkers.map(
        (b) =>
          `${b.key === "other" ? labels.biomarkers.title : b.key === "pdl1" ? "PD-L1" : b.key.toUpperCase()}: ${b.value}${b.interpretation ? ` — ${b.interpretation}` : ""}${b.evidence.length ? ` (${evidence(b.evidence)})` : ""}`,
      ),
    ),
    `## ${labels.alterations.title}`,
    `| ${[labels.alterations.gene, labels.alterations.alteration, labels.alterations.classification, labels.tier.title, labels.tier.basis].map(e).join(" | ")} |\n| --- | --- | --- | --- | --- |\n${result.alterations.map((a) => `| ${[a.gene ?? labels.markdown.unavailable, a.alteration, a.classification ?? labels.markdown.unavailable, mtbTierLabel(a.tier, labels), mtbTierBasis(a.tier, labels)].map(e).join(" | ")} |`).join("\n")}`,
    ...result.alterations.map((a) => {
      const attributes = [
        a.hgvs,
        a.vaf ? `VAF: ${a.vaf}` : null,
        a.copyNumber ? `CN: ${a.copyNumber}` : null,
      ].filter((v): v is string => !!v);
      const sources = evidence([...a.evidence, ...a.tier.evidence]);
      return [
        `### ${e([a.gene, a.alteration].filter(Boolean).join(" · "))}`,
        attributes.length ? list(attributes) : "",
        `${e(labels.markdown.rationale)}: ${e(a.tier.rationale)}`,
        a.clinicalNotes.length ? list(a.clinicalNotes) : "",
        sources ? `${e(labels.markdown.evidence)}: ${e(sources)}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }),
    `## ${labels.gaps.title}`,
    list(result.dataGaps),
    `### ${labels.gaps.conflicts}`,
    list(
      result.conflicts.map(
        (c) =>
          `${c.topic}: ${labels.references.pathology}: ${c.pathologyValue ?? labels.markdown.unavailable}; ${labels.references.genomics}: ${c.genomicsValue ?? labels.markdown.unavailable}`,
      ),
    ),
    `### ${labels.gaps.notReported}`,
    list(result.notReported),
    `## ${labels.discussion.title}`,
    list(
      result.discussionItems.map(
        (d) =>
          `${d.question}${
            d.alterationIds.length
              ? ` (${d.alterationIds
                  .map((id) => {
                    const a = result.alterations.find((a) => a.id === id);
                    return [a?.gene, a?.alteration].filter(Boolean).join(" · ");
                  })
                  .join(", ")})`
              : ""
          }${d.evidence.length ? ` — ${evidence(d.evidence)}` : ""}`,
      ),
    ),
    `## ${labels.limitations.title}`,
    list(result.limitations),
    `## ${labels.references.title}`,
    renderMtbReferences(result),
    e(labels.trialsCta.description),
  ].join("\n\n");
}
