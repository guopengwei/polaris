import { MAX_TRIAL_ASSESSMENT_LIMIT } from "~/lib/services/trial-matching/constants";
import {
  DISCOVERY_FIT_STATUS_SCORE,
  DISCOVERY_FIT_WEIGHTS,
} from "~/lib/trial-candidate-assessment/discovery-fit";

export const SEARCH_MODEL = "gemini-4-hydrogen";
export const TRIAL_MATCHER_MODEL_TIMEOUT_MS = 5 * 60_000;
export const DEFAULT_CONTEXT_HASH = "unknown";
export const MAX_STORED_TRIALS = MAX_TRIAL_ASSESSMENT_LIMIT;
export const MAX_CONTEXT_CHARS = 50_000;
export const MAX_CRITERIA_CHARS = 25_000;
export const MAX_ENHANCED_EVIDENCE_SOURCE_CHARS = 15_000;
export const TRIAL_GUIDELINE_SEED_MAX_CHARS = 6_000;
export const MAX_EXTENDED_RESULTS = MAX_STORED_TRIALS * 2;
export const MAX_PAGINATED_PAGES = 5;
export const CTGOV_BATCH_SIZE = 5;
// Bound response work as well as prompt size; long criterion outputs time out.
export const ASSESSMENT_BATCH_SIZE = 4;
export const MAX_COMPACT_BATCH_TRIALS = 8;
export const MAX_COMPACT_BATCH_CRITERIA = 192;
export const ASSESSMENT_BATCH_CONCURRENCY = 5;
export const TARGET_BATCH_CONTEXT_CHARS = 120_000;
export const MAX_QUERY_PLANS = 12;
export const DECISION_SCORE_WEIGHT = 0.7;
export const FIT_SCORE_WEIGHT = 0.3;
export const DEFAULT_LOCATION_FALLBACK = "Any location";
export const DEFAULT_LOCATION_KEY = DEFAULT_LOCATION_FALLBACK.toLowerCase();
export const MAX_LOCATION_SUMMARY_ITEMS = 5;
export const NO_LOCATION_PREFERENCE_TOKENS = new Set(
  [
    DEFAULT_LOCATION_KEY,
    "any",
    "global",
    "worldwide",
    "anywhere",
    "all",
    "not specified",
  ].map((value) => value.toLowerCase()),
);
export const COUNTRY_ALIAS_TO_CANONICAL = new Map<string, string>([
  ["united states", "united states"],
  ["us", "united states"],
  ["u.s.", "united states"],
  ["u.s.a.", "united states"],
  ["usa", "united states"],
  ["united states of america", "united states"],
  ["america", "united states"],
  ["canada", "canada"],
  ["mexico", "mexico"],
  ["brazil", "brazil"],
  ["argentina", "argentina"],
  ["united kingdom", "united kingdom"],
  ["uk", "united kingdom"],
  ["u.k.", "united kingdom"],
  ["great britain", "united kingdom"],
  ["england", "united kingdom"],
  ["ireland", "ireland"],
  ["france", "france"],
  ["germany", "germany"],
  ["italy", "italy"],
  ["spain", "spain"],
  ["portugal", "portugal"],
  ["netherlands", "netherlands"],
  ["belgium", "belgium"],
  ["switzerland", "switzerland"],
  ["austria", "austria"],
  ["poland", "poland"],
  ["sweden", "sweden"],
  ["norway", "norway"],
  ["denmark", "denmark"],
  ["finland", "finland"],
  ["japan", "japan"],
  ["china", "china"],
  ["india", "india"],
  ["singapore", "singapore"],
  ["south korea", "south korea"],
  ["korea", "south korea"],
  ["taiwan", "taiwan"],
  ["hong kong", "hong kong"],
  ["australia", "australia"],
  ["new zealand", "new zealand"],
]);
export const STATUS_FILTER_PARAMS = [
  "RECRUITING",
  "ENROLLING_BY_INVITATION",
  "NOT_YET_RECRUITING",
] as const;
export const RECRUITING_STATUS_SET = new Set(
  ["recruiting", "enrolling by invitation", "not yet recruiting"].map((value) =>
    value.toLowerCase(),
  ),
);

export const DECISION_ORDER = {
  "Likely Eligible": 0,
  "Potential Fit": 1,
  "More Information Needed": 2,
  "Likely Ineligible": 3,
  "Not Assessed": 4,
  Unknown: 5,
  Error: 6,
} as const;
export const MAX_DECISION_ORDER_VALUE = Math.max(
  ...Object.values(DECISION_ORDER),
);

export const STATUS_SCORE_MAP = new Map(DISCOVERY_FIT_STATUS_SCORE);

export const MIN_POSITIVE_FIT_SCORE = 4;
export const INTERVENTIONAL_STUDY_TYPE = "INTERVENTIONAL";
export const TREATMENT_PRIMARY_PURPOSE = "TREATMENT";
export const BASKET_TRIAL_DISEASE_MATCH_FACTOR = 0.7;
export const SUBTYPE_MISSING_MATCH_FACTOR = 0.92;
export const BROAD_CONDITION_TERMS = new Set(
  [
    "cancer",
    "cancers",
    "carcinoma",
    "carcinomas",
    "tumor",
    "tumors",
    "tumour",
    "tumours",
    "neoplasm",
    "neoplasms",
    "malignancy",
    "malignancies",
    "metastatic cancer",
    "advanced cancer",
    "metastatic carcinoma",
    "advanced malignancy",
    "advanced malignancies",
    "solid tumor",
    "solid tumors",
    "solid tumour",
    "solid tumours",
    "advanced solid tumor",
    "advanced solid tumors",
    "advanced solid tumour",
    "advanced solid tumours",
    "advanced solid cancer",
    "advanced solid cancers",
    "advanced solid malignancy",
    "advanced solid malignancies",
  ].map((term) => term.toLowerCase()),
);

export const BASKET_TRIAL_TERMS = [
  "solid tumor",
  "solid tumour",
  "solid tumors",
  "solid tumours",
  "advanced solid tumor",
  "advanced solid tumour",
  "advanced solid tumors",
  "advanced solid tumours",
  "advanced solid cancers",
  "advanced solid malignancy",
  "advanced solid malignancies",
  "advanced malignancy",
  "advanced malignancies",
  "advanced cancer",
  "advanced cancers",
  "metastatic solid tumor",
  "metastatic solid tumour",
] as const;

export const WEIGHTS = {
  condition: DISCOVERY_FIT_WEIGHTS.disease,
  subtype: DISCOVERY_FIT_WEIGHTS.subtype,
  biomarker: DISCOVERY_FIT_WEIGHTS.biomarker,
  mutation: DISCOVERY_FIT_WEIGHTS.mutation,
  related: DISCOVERY_FIT_WEIGHTS.stage,
  location: 4,
  status: DISCOVERY_FIT_WEIGHTS.status,
  exactVariantBonus: DISCOVERY_FIT_WEIGHTS.exactVariant,
  targetedTherapyContext: DISCOVERY_FIT_WEIGHTS.therapyTheme,
} as const;

export const LOCATION_TIER_SCORE = {
  city: WEIGHTS.location,
  region: Math.max(WEIGHTS.location - 1, 1),
  country: Math.max(WEIGHTS.location - 2, 1),
} as const;

export const THERAPY_THEMES: {
  key: "targeted" | "immunotherapy" | "cell";
  label: string;
  terms: string[];
}[] = [
  {
    key: "targeted",
    label: "targeted therapy",
    terms: ["targeted therapy", "tyrosine kinase inhibitor", "TKI"],
  },
  {
    key: "immunotherapy",
    label: "immunotherapy",
    terms: ["immunotherapy", "checkpoint inhibitor", "PD-1", "PD-L1", "CTLA-4"],
  },
  {
    key: "cell",
    label: "cell therapy",
    terms: ["cell therapy", "CAR T", "CAR-T", "TIL", "adoptive cell"],
  },
];
