export const TRIAL_CRITERION_REFERENCE_CONTRACT = "criterion-reference-v6";

export interface RegistryCriterion {
  id: string;
  text: string;
  normalizedText: string;
  /** UTF-16 offsets into the unmodified registry text, end exclusive. */
  sourceStart: number;
  sourceEnd: number;
  heading?: string;
  kind?: "inclusion" | "exclusion";
}

export function normalizeRegistryCriterionText(value: string): string {
  return value.normalize("NFKC").replace(/\s+/gu, " ").trim().toLowerCase();
}

export function indexExplicitRegistryCriteria(
  value: string,
): RegistryCriterion[] {
  const criteria: RegistryCriterion[] = [];
  let kind: RegistryCriterion["kind"];
  let heading: string | undefined;
  // Never deduplicate by wording: a later occurrence may reverse polarity.
  // Continuations remain adjacent, independently reviewable evidence. They
  // must not disappear just because an earlier line used a bullet.
  for (const match of value.matchAll(/[^\r\n]+/gu)) {
    const line = match[0];
    let text = line
      .trim()
      .replace(/^(?:\\?[-*•]|\(?\d+[.)]|[a-z][.)])\s+/iu, "");
    if (!text) continue;
    const section =
      /^(?:key\s+)?(inclusion|exclusion)(?:\s+criteria)?(?:\s*[:：]\s*|$)/iu.exec(
        text,
      );
    if (section) {
      kind =
        section[1]?.toLowerCase() === "inclusion" ? "inclusion" : "exclusion";
      heading = section[0].trim();
      text = text.slice(section[0].length).trim();
      if (!text) continue;
    } else if (
      isRegistryCriteriaHeading(text) ||
      text.startsWith("[...middle omitted")
    ) {
      heading = undefined;
      kind = undefined;
      continue;
    } else if (/(?:criteria|eligibility)\s*[:：]$/iu.test(text)) {
      // Unknown section: do not inherit an earlier inclusion/exclusion kind.
      heading = text;
      kind = undefined;
    }
    const sourceStart = match.index + line.lastIndexOf(text);
    criteria.push({
      id: `criterion:${criteria.length + 1}`,
      text,
      normalizedText: normalizeRegistryCriterionText(text),
      sourceStart,
      sourceEnd: sourceStart + text.length,
      ...(kind ? { kind } : {}),
      ...(heading ? { heading } : {}),
    });
  }
  return criteria;
}

export function formatRegistryCriteriaWithIds(value: string): string {
  let cursor = 0;
  const parts: string[] = [];
  for (const criterion of indexExplicitRegistryCriteria(value)) {
    parts.push(
      value.slice(cursor, criterion.sourceStart),
      `[${criterion.id}] `,
    );
    cursor = criterion.sourceStart;
  }
  parts.push(value.slice(cursor));
  return parts.join("");
}

function isRegistryCriteriaHeading(value: string): boolean {
  return /^(?:(?:key\s+)?(?:inclusion|exclusion|eligibility)(?:\s+and\s+exclusion)?\s+criteria|criteria)\s*:?$/iu.test(
    value,
  );
}
