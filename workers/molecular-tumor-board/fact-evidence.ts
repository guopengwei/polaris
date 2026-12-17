import {
  type GroundedClaimV1,
  type GroundedEvidenceBundleV1,
  isGroundedEvidenceBundleV1,
  validateGroundedClaims,
} from "@workers/shared/grounded-evidence";
import type {
  MtbExtraction,
  MtbResult,
  MtbTier,
} from "~/lib/analysis-report/mtb-result";
import { MTB_TIER_SYSTEM_LABELS } from "~/lib/analysis-report/mtb-result-markdown";

import {
  attributeMatches,
  MTB_ATTRIBUTES,
  parseAttributeColumns,
} from "./attribute-evidence";

type Source = "patient:pathology" | "patient:genomics";
type Alteration = MtbResult["alterations"][number];
type TierEvidence = MtbTier["evidence"][number];

export type MtbSourceProof = {
  /** Digest verified by loadPinnedTumorBoardSources over both exact revisions. */
  sourceDigest: string;
  sourceText: Record<Source, string>;
};

const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .replace(/\u00ad/gu, "")
    .replace(/(\p{L})[-‐‑]\s*\r?\n\s*(?=\p{Ll})/gu, "$1")
    .replace(/\s+/gu, " ")
    .trim()
    .toLowerCase();

// Accept only a single affirmative record. A loose token search would allow
// another row's tier, a negation, or a different tier system on the same line.
function parseRow(text: string) {
  const match = normalize(text).match(
    /^(.+?)\s+[-‐‑‒–—|:]\s+(amp\/asco\/cap|escat|oncokb)\s+(?:tier|level)\s+([a-z0-9.-]+)$/u,
  );
  return {
    ...parseAttributeColumns(match?.[1] ?? normalize(text)),
    system: match?.[2],
    level: match?.[3],
  };
}

function matchesTier(text: string, identity: string, tier: MtbTier) {
  const row = parseRow(text);
  return (
    !!tier.level &&
    row.identity === identity &&
    row.system === normalize(MTB_TIER_SYSTEM_LABELS[tier.system]) &&
    row.level === normalize(tier.level)
  );
}

export function alterationIdentity(
  a: Pick<Alteration, "gene" | "alteration" | "hgvs">,
) {
  if (!a.gene || !a.alteration || normalize(a.gene) === normalize(a.alteration))
    return "";
  if (!/^[A-Za-z0-9.-]+$/u.test(a.gene)) return "";
  // A negative record must not be promoted by copying the negation into
  // the alteration label instead of providing an affirmative identity.
  if (
    /\b(?:no|not|negative|absent|undetected|without|excluded|wild[ -]?type)\b|未检出|未见|阴性/iu.test(
      [a.gene, a.alteration, a.hgvs].join(" "),
    )
  )
    return "";
  const labels = [a.gene, a.alteration];
  if (a.hgvs && normalize(a.hgvs) !== normalize(a.alteration))
    labels.push(a.hgvs);
  return normalize(labels.join(" "));
}

export function biomarkerIdentity(key: string, value: string) {
  if (key === "other")
    return /^[^:\n]+:\s*\S/u.test(value) ? normalize(value) : "";
  return normalize((key === "pdl1" ? "PD-L1" : key) + ": " + value);
}

type Row = {
  sourceRef: Source;
  factId: string;
  locator: string;
  quote: string;
  identity: string;
  attributes: ReturnType<typeof parseAttributeColumns>["attributes"];
  system: string | undefined;
};

export function indexMtbSources(input: MtbSourceProof) {
  const rows = new Map<string, Row>();
  if (!/^[a-f0-9]{64}$/u.test(input.sourceDigest)) return rows;
  for (const sourceRef of ["patient:pathology", "patient:genomics"] as const) {
    const text = input.sourceText[sourceRef];
    // Offsets are UTF-16 units into the original pinned source, even when an
    // OCR line wrap is normalized solely for comparison.
    let start = 0;
    let line = 1;
    let firstLine = 1;
    for (const match of text.matchAll(/\r?\n|$/gu)) {
      const end = match.index;
      line++;
      const quote = text.slice(start, end).trim();
      if (
        end < text.length &&
        /\p{L}[-‐‑]$/u.test(quote) &&
        /^\s*\p{Ll}/u.test(text.slice(end + match[0].length))
      )
        continue;
      if (quote && quote.length <= 300) {
        const offset = start + text.slice(start, end).indexOf(quote);
        const factId = [
          "fact",
          input.sourceDigest,
          sourceRef,
          offset,
          offset + quote.length,
        ].join(":");
        rows.set(factId, {
          sourceRef,
          factId,
          locator: "L" + firstLine,
          quote,
          ...parseRow(quote),
        });
      }
      start = end + match[0].length;
      firstLine = line;
    }
  }
  return rows;
}

export function bindMtbFacts(
  extraction: MtbExtraction | null,
  input: MtbSourceProof,
  rows = indexMtbSources(input),
) {
  const byIdentity = new Map<string, Row[]>();
  for (const row of rows.values()) {
    const key = row.sourceRef + ":" + row.identity;
    const candidates = byIdentity.get(key) ?? [];
    candidates.push(row);
    byIdentity.set(key, candidates);
  }
  const bindings = new Map<string, Alteration["evidence"]>();
  for (const entry of extraction?.factProvenance ?? []) {
    const identity = parseRow(entry.fact).identity;
    const candidates = byIdentity.get(entry.sourceRef + ":" + identity);
    if (!candidates || candidates.length !== 1) continue;
    const row = candidates[0];
    if (
      !row ||
      (normalize(entry.fact) !== row.identity &&
        normalize(entry.fact) !== normalize(row.quote))
    )
      continue;
    const evidence = bindings.get(identity) ?? [];
    if (!evidence.some((e) => e.factId === row.factId)) {
      // Keep the source tier out of the fact itself: only tier verification
      // may promote a tier to the structured result, Markdown or PDF.
      evidence.push({
        sourceRef: row.sourceRef,
        factId: row.factId,
        locator: row.locator,
      });
    }
    bindings.set(identity, evidence);
  }
  return (identity: string) => (identity ? (bindings.get(identity) ?? []) : []);
}

// Strip unsupported values before checkpointing, external research, legacy
// Markdown or structured assembly. Keep identity evidence and attach the
// attribute names to the exact row span that proved each normalized value.
export function projectMtbExtraction(
  extraction: MtbExtraction | null,
  proof: MtbSourceProof,
  gap: string,
) {
  const rows = indexMtbSources(proof);
  const evidenceFor = bindMtbFacts(extraction, proof, rows);
  const byIdentity = new Map<string, Row[]>();
  for (const row of rows.values()) {
    if (!Object.keys(row.attributes).length) continue;
    const existing = byIdentity.get(row.identity) ?? [];
    existing.push(row);
    byIdentity.set(row.identity, existing);
  }
  if (!extraction) return { projected: null, rows, evidenceFor };
  const projected = structuredClone(extraction);
  let rejected = false;
  const retained = new Set<string>();
  const accept = (identity: string) => {
    if (!evidenceFor(identity).length) {
      rejected = true;
      return false;
    }
    retained.add(identity);
    return true;
  };
  // Filter before assigning IDs: compacted arrays must never inherit
  // interpretation, tiers, or notes intended for a rejected record.
  for (const records of Object.values(projected.alterations)) {
    let count = 0;
    for (const record of records) {
      const identity = alterationIdentity({
        gene: record.gene ?? null,
        alteration:
          record.alteration ?? record.proteinChange ?? record.hgvs ?? "",
        hgvs: record.hgvs ?? null,
      });
      if (!accept(identity)) continue;
      const evidence = evidenceFor(identity);
      for (const key of MTB_ATTRIBUTES) {
        const value = record[key];
        if (value == null) continue;
        const matches = evidence.filter((entry) => {
          const row = entry.factId && rows.get(entry.factId);
          return row && attributeMatches(key, value, row.attributes[key]);
        });
        const conflict = byIdentity
          .get(identity)
          ?.some(
            (row) =>
              key in row.attributes &&
              !attributeMatches(key, value, row.attributes[key]),
          );
        if (!matches.length || conflict) {
          rejected = true;
          record[key] = null;
        } else {
          for (const match of matches) {
            const keys = match.verifiedAttributes ?? [];
            if (!keys.includes(key)) match.verifiedAttributes = [...keys, key];
          }
        }
      }
      // The legacy renderer prints all fields in the record; carry only
      // the bound identity and the individually checked attributes.
      records[count++] = {
        gene: record.gene ?? null,
        alteration:
          record.alteration ?? record.proteinChange ?? record.hgvs ?? null,
        hgvs: record.hgvs ?? null,
        vaf: record.vaf ?? null,
        copyNumber: record.copyNumber ?? null,
        classification: record.classification ?? null,
      };
    }
    records.length = count;
  }
  for (const key of ["msi", "tmb", "pdl1", "er", "pr", "her2"] as const) {
    const value = projected.biomarkers[key];
    if (value !== null && !accept(biomarkerIdentity(key, value)))
      projected.biomarkers[key] = null;
  }
  projected.biomarkers.other = projected.biomarkers.other.filter((value) =>
    accept(biomarkerIdentity("other", value)),
  );
  // Reconstruct provenance exclusively from bound rows. This also makes
  // repeated projection of a checkpoint independent of model locators.
  projected.factProvenance = [...retained].flatMap((identity) =>
    evidenceFor(identity).flatMap((e) => {
      const row = e.factId && rows.get(e.factId);
      return row
        ? [
            {
              fact: row.identity,
              sourceRef: row.sourceRef,
              locator: row.locator,
            },
          ]
        : [];
    }),
  );
  if (rejected || !retained.size)
    projected.sourceGaps = [...new Set([gap, ...projected.sourceGaps])];
  return { projected, rows, evidenceFor };
}

export function verifiedMtbClaims(input: {
  groundingStatus: "verified" | "partial";
  bundle: GroundedEvidenceBundleV1 | null;
  claims?: GroundedClaimV1[];
}) {
  const claims = new Map<string, GroundedClaimV1>();
  if (
    input.groundingStatus !== "verified" ||
    !isGroundedEvidenceBundleV1(input.bundle) ||
    !input.claims?.length
  )
    return claims;
  try {
    for (const claim of validateGroundedClaims(input.bundle, input.claims)) {
      if (claim.spanRefs.length === 1) claims.set(claim.id, claim);
    }
  } catch {
    claims.clear();
  }
  return claims;
}

export function bindMtbTier(
  alteration: Alteration,
  context: MtbResult["tumorContext"],
  rows: ReturnType<typeof indexMtbSources>,
  claims: ReturnType<typeof verifiedMtbClaims>,
): MtbTier | null {
  const tier = alteration.tier;
  const identity = alterationIdentity(alteration);
  if (!identity || !tier.evidence.length) return null;
  const facts = alteration.evidence.flatMap((e) => {
    const row = e.factId ? rows.get(e.factId) : null;
    return row && row.identity === identity && row.sourceRef === e.sourceRef
      ? [row]
      : [];
  });
  if (!facts.length) return null;
  const evidence: TierEvidence[] = [];
  for (const e of tier.evidence) {
    if (tier.basis === "source_reported") {
      const row = facts.find((f) => f.sourceRef === e.sourceRef);
      if (
        !row ||
        !e.quote ||
        !matchesTier(row.quote, identity, tier) ||
        !matchesTier(e.quote, identity, tier) ||
        normalize(row.quote).replace(/ [‐‑‒–—] /gu, " - ") !==
          normalize(e.quote).replace(/ [‐‑‒–—] /gu, " - ")
      )
        return null;
      evidence.push({
        sourceRef: row.sourceRef,
        locator: row.locator,
        quote: row.quote,
      });
    } else {
      const claim = claims.get(e.locator);
      if (
        !claim ||
        claim.topic === "care_team_question" ||
        !context.tumorType ||
        !context.stageOrGrade ||
        !claim.sourceRefs.some(
          (ref) => ref.replace(/^external:/u, "ext:") === e.sourceRef,
        )
      )
        return null;
      const tumor = [context.tumorType, context.histology, context.stageOrGrade]
        .filter(Boolean)
        .join(" | ");
      if (
        !matchesTier(
          claim.statement,
          normalize(tumor + " | " + identity),
          tier,
        ) ||
        (e.quote && e.quote !== claim.statement) ||
        claim.statement.length > 300
      )
        return null;
      evidence.push({
        sourceRef: e.sourceRef,
        locator: claim.id,
        quote: claim.statement,
      });
    }
  }
  return { ...tier, evidence };
}
