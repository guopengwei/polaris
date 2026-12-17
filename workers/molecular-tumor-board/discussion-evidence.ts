import type { MtbResult } from "~/lib/analysis-report/mtb-result";
import type { indexMtbSources, verifiedMtbClaims } from "./fact-evidence";

type Discussion = MtbResult["discussionItems"][number];
type Alteration = MtbResult["alterations"][number];

// A source ID does not verify wording. A fact citation must select this
// alteration's pinned row; an external citation selects one verified span.
// Never promote unconstrained model prose just because a quotation is real.
export function bindMtbDiscussion(
  items: Discussion[],
  alterations: Alteration[],
  rows: ReturnType<typeof indexMtbSources>,
  claims: ReturnType<typeof verifiedMtbClaims>,
  defaultQuestion: string,
): Discussion[] | null {
  const result: Discussion[] = [];
  for (const item of items) {
    if (!item.evidence.length) continue;
    const linked = new Set(item.alterationIds);
    const covered = new Set<string>();
    const evidence: Discussion["evidence"] = [];
    let question = defaultQuestion;
    for (const ref of item.evidence) {
      if (ref.sourceRef.startsWith("patient:")) {
        if (!ref.quote) return null;
        const matches = alterations.filter(
          (a) =>
            linked.has(a.id) &&
            a.evidence.some((e) => {
              const row = e.factId && rows.get(e.factId);
              return (
                row &&
                row.sourceRef === ref.sourceRef &&
                row.locator === ref.locator &&
                row.quote === ref.quote &&
                // A discussion must not reintroduce an unverified tier.
                (!row.system ||
                  a.tier.evidence.some(
                    (t) =>
                      t.sourceRef === row.sourceRef && t.quote === row.quote,
                  ))
              );
            }),
        );
        if (matches.length !== 1 || !matches[0]) return null;
        covered.add(matches[0].id);
        evidence.push(ref);
      } else {
        const claim = claims.get(ref.locator);
        if (
          !claim ||
          claim.statement.length > 300 ||
          (ref.quote !== undefined && ref.quote !== claim.statement) ||
          !claim.sourceRefs.some(
            (source) => source.replace(/^external:/u, "ext:") === ref.sourceRef,
          )
        )
          return null;
        if (
          claim.topic === "care_team_question" &&
          item.question === claim.statement
        )
          question = claim.statement;
        evidence.push({
          sourceRef: ref.sourceRef,
          locator: claim.id,
          quote: claim.statement,
        });
      }
    }
    if (linked.size !== covered.size) return null;
    if (evidence.length)
      result.push({
        id: "question-" + (result.length + 1),
        question,
        alterationIds: [...linked],
        evidence,
      });
  }
  return result;
}
