import { getSnapshotConditionLabel } from "~/lib/documents/metadata-contracts";

// Only a previously resolved primary diagnosis or an explicit search term
// may authorize a search. Never infer one from a substring in a narrative.
export function isUsableTrialCondition(
  value: string | undefined | null,
): value is string {
  if (!value?.trim() || value.length > 400) return false;
  const text = value.normalize("NFKC").trim().replace(/\s+/gu, " ");
  if (
    /\b(no|not|negative for|absent|denies|denied|without|unconfirmed|possible|suspected|ruled? out|screening|history|historical|prior|previous|family|resolved|remission|unknown|unspecified|none|uncertain|unlikely|n\/a|r\/o)\b|[?？]|未见|未見|排除|无|無|既往|病史|家族|疑似|待查|否认|否認/iu.test(
      text,
    )
  )
    return false;
  return !/^(?:(?:advanced|metastatic|solid|malignant) )*(?:cancers?|carcinomas?|tumou?rs?|malignanc(?:y|ies)|neoplasms?|oncology|癌|肿瘤|腫瘤|恶性肿瘤|惡性腫瘤)$/iu.test(
    text,
  );
}

export function trialSearchCondition(
  metadata: string | null,
  override?: string,
) {
  const label = override?.trim() || getSnapshotConditionLabel(metadata);
  return isUsableTrialCondition(label) ? label : null;
}
