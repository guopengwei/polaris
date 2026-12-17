// Only constants from this vocabulary may enter a search-enabled prompt.
// These are population-level literature topics, not extracted diagnoses or
// assertions about marker positivity. Never forward dates, variant strings,
// free text, prior output, clinical packets or identifiers to a search tool.
const topics = [
  [
    "lung cancer",
    /\b(?:NSCLC|SCLC|lung (?:cancer|carcinoma|adenocarcinoma))\b|肺癌/iu,
  ],
  ["breast cancer", /\bbreast (?:cancer|carcinoma)\b|乳腺癌/iu],
  [
    "prostate cancer",
    /\bprostate (?:cancer|carcinoma|adenocarcinoma)\b|前列腺癌/iu,
  ],
  [
    "colorectal cancer",
    /\b(?:colon|rectal|colorectal) (?:cancer|carcinoma|adenocarcinoma)\b|结直肠癌|结肠癌|直肠癌/iu,
  ],
  [
    "gastric cancer",
    /\b(?:gastric|stomach) (?:cancer|carcinoma|adenocarcinoma)\b|胃癌/iu,
  ],
  ["liver cancer", /\b(?:HCC|liver cancer|hepatocellular carcinoma)\b|肝癌/iu],
  [
    "pancreatic cancer",
    /\b(?:PDAC|pancreatic (?:cancer|adenocarcinoma))\b|胰腺癌/iu,
  ],
  ["kidney cancer", /\b(?:RCC|kidney cancer|renal cell carcinoma)\b|肾癌/iu],
  ["bladder cancer", /\b(?:bladder cancer|urothelial carcinoma)\b|膀胱癌/iu],
  ["ovarian cancer", /\bovarian (?:cancer|carcinoma)\b|卵巢癌/iu],
  ["cervical cancer", /\bcervical (?:cancer|carcinoma)\b|宫颈癌/iu],
  [
    "endometrial cancer",
    /\bendometrial (?:cancer|carcinoma|adenocarcinoma)\b|子宫内膜癌/iu,
  ],
  ["melanoma", /\bmelanoma\b|黑色素瘤/iu],
  ["lymphoma", /\blymphoma\b|淋巴瘤/iu],
  ["leukemia", /\b(?:leukemia|leukaemia)\b|白血病/iu],
] as const;
const focuses = [
  ["clinical trials", /\btrials?\b|临床试验/iu],
  ["safety", /\bsafety\b|side effects?|不良反应|副作用/iu],
  ["diagnosis", /\bdiagnosis\b|诊断/iu],
  ["resistance", /\bresistance\b|耐药/iu],
] as const;
type Topic = (typeof topics)[number][0];
type Focus = (typeof focuses)[number][0] | "treatment evidence";
type SearchBrief = { topic: Topic; focus: Focus };

export function deepSearchPermitted(env: object | undefined) {
  return (
    (env as { GROUNDED_EVIDENCE_V1_DEEP_SEARCH?: unknown } | undefined)
      ?.GROUNDED_EVIDENCE_V1_DEEP_SEARCH === "true"
  );
}

export function searchTopic(input: {
  userQuery: string;
  patientContext?: string;
}): SearchBrief | null {
  const stated = topics.filter(([, pattern]) => pattern.test(input.userQuery));
  const candidates = stated.length
    ? stated
    : topics.filter(([, pattern]) => pattern.test(input.patientContext ?? ""));
  if (candidates.length !== 1 || !candidates[0]) return null;
  const focus =
    focuses.find(([, pattern]) => pattern.test(input.userQuery))?.[0] ??
    "treatment evidence";
  return { topic: candidates[0][0], focus };
}

export function approvedSearchBrief(
  env: object | undefined,
  input: { userQuery: string; patientContext?: string },
) {
  if (!deepSearchPermitted(env)) throw new Error("External research disabled");
  const brief = searchTopic(input);
  if (!brief) throw new Error("Research topic unavailable");
  return JSON.stringify(brief);
}
