const RAW_DYNAMIC_BIOMARKERS = [
  "PSA",
  "FREE PSA",
  "FPSA",
  "CEA",
  "CA 19-9",
  "CA19-9",
  "CA 125",
  "CA-125",
  "CA125",
  "AFP",
  "HCG",
  "BETA-HCG",
  "BETA HCG",
  "LDH",
  "CA 15-3",
  "CA15-3",
  "CA 27.29",
  "CA27.29",
  "CA 27-29",
  "CA27-29",
  "CYFRA 21-1",
  "CYFRA21-1",
  "NSE",
  "SCC",
  "SCC-AG",
  "PROGRP",
  "HE4",
  "THYROGLOBULIN",
  "CALCITONIN",
  "CHROMOGRANIN A",
  "B2M",
  "BETA-2 MICROGLOBULIN",
  "CA 72-4",
  "CA72-4",
  "DCP",
  "PIVKA-II",
  "5-HIAA",
  "TG",
];

const RAW_IHC_EXCLUSIONS = [
  "ER",
  "PR",
  "HER2",
  "AR",
  "KI-67",
  "P53",
  "TTF-1",
  "GATA3",
  "PAX8",
  "WT1",
  "S100",
  "CK7",
  "CK20",
  "CDX2",
  "P40",
  "P63",
  "CD3",
  "CD20",
  "CD117",
  "DOG1",
  "SYNAPTOPHYSIN",
  "CHROMOGRANIN",
  "HMB-45",
  "MELAN-A",
  "PD-L1",
  "PDL1",
  "PD L1",
];

const RAW_GENETIC_HINTS = [
  "EGFR",
  "KRAS",
  "NRAS",
  "HRAS",
  "BRAF",
  "ALK",
  "ROS1",
  "RET",
  "NTRK",
  "NTRK1",
  "NTRK2",
  "NTRK3",
  "MET",
  "ERBB2",
  "HER2 AMPLIFICATION",
  "BRCA1",
  "BRCA2",
  "PIK3CA",
  "PTEN",
  "TP53",
  "ATM",
  "IDH1",
  "IDH2",
  "FGFR2",
  "FGFR3",
  "KIT",
  "PDGFRA",
  "MSI",
  "MICROSATELLITE",
  "TMB",
  "FUSION",
  "REARRANGEMENT",
  "AMPLIFICATION",
  "DELETION",
  "INSERTION",
  "VARIANT",
  "MUTATION",
  "EXON",
  "FISH",
  "NGS",
];

export interface BiomarkerReferenceRange {
  min: number;
  max: number;
  unit: string;
}

export const BIOMARKER_REFERENCE_RANGES: Record<
  string,
  BiomarkerReferenceRange
> = {
  PSA: { min: 0, max: 4.0, unit: "ng/mL" },
  "FREE PSA": { min: 0, max: 4.0, unit: "ng/mL" },
  FPSA: { min: 0, max: 4.0, unit: "ng/mL" },
  CEA: { min: 0, max: 3.0, unit: "ng/mL" },
  "CA 19-9": { min: 0, max: 37, unit: "U/mL" },
  "CA 125": { min: 0, max: 35, unit: "U/mL" },
  AFP: { min: 0, max: 10, unit: "ng/mL" },
  HCG: { min: 0, max: 5, unit: "mIU/mL" },
  "BETA-HCG": { min: 0, max: 5, unit: "mIU/mL" },
  LDH: { min: 140, max: 280, unit: "U/L" },
  "CA 15-3": { min: 0, max: 30, unit: "U/mL" },
  "CA 27-29": { min: 0, max: 38, unit: "U/mL" },
  "CYFRA 21-1": { min: 0, max: 3.3, unit: "ng/mL" },
  NSE: { min: 0, max: 16.3, unit: "ng/mL" },
  SCC: { min: 0, max: 1.5, unit: "ng/mL" },
  "SCC-AG": { min: 0, max: 1.5, unit: "ng/mL" },
  PROGRP: { min: 0, max: 50, unit: "pg/mL" },
  HE4: { min: 0, max: 150, unit: "pmol/L" },
  THYROGLOBULIN: { min: 1.4, max: 78, unit: "ng/mL" },
  CALCITONIN: { min: 0, max: 10, unit: "pg/mL" },
  "CHROMOGRANIN A": { min: 0, max: 100, unit: "ng/mL" },
  B2M: { min: 0, max: 2.5, unit: "mg/L" },
  "BETA-2 MICROGLOBULIN": { min: 0, max: 2.5, unit: "mg/L" },
  "CA 72-4": { min: 0, max: 6.9, unit: "U/mL" },
  DCP: { min: 0, max: 40, unit: "mAU/mL" },
  "PIVKA-II": { min: 0, max: 40, unit: "mAU/mL" },
  "5-HIAA": { min: 2, max: 8, unit: "mg/24h" },
  TG: { min: 1.4, max: 78, unit: "ng/mL" },
};

export const BIOMARKER_DESCRIPTIONS: Record<string, string> = {
  PSA: "Prostate-Specific Antigen (PSA) is a protein produced by both normal and malignant cells of the prostate gland. The PSA test measures the level of PSA in a man's blood. Elevated levels can indicate prostate cancer, but also benign conditions such as enlarged prostate (BPH) or prostatitis. It is used for screening, monitoring treatment effectiveness, and checking for recurrence.",
  "FREE PSA":
    "Free PSA is a component of the total PSA in the blood. The ratio of free PSA to total PSA is used to help distinguish between benign prostate conditions and prostate cancer, especially in cases where total PSA levels are moderately elevated.",
  CEA: "Carcinoembryonic Antigen (CEA) is a protein found in the blood of some people with cancer. It is most often used to monitor colorectal cancer treatment and recurrence, but can also be elevated in cancers of the breast, lung, and pancreas, as well as in non-cancerous conditions like smoking, infection, and inflammatory bowel disease.",
  "CA 19-9":
    "CA 19-9 (carbohydrate antigen 19-9) is a protein used as a tumor marker, primarily for pancreatic cancer, but also in the management of other gastrointestinal and non-gastrointestinal cancers. It is a blood test that helps track how well a treatment is working, if the cancer has returned, and can help with prognosis, though it is not a standalone diagnostic tool because high levels can also be caused by benign conditions like gallstones, pancreatitis, and liver disease.",
  "CA 125":
    "CA 125 (Cancer Antigen 125) is a protein found in the blood. It is primarily used to monitor treatment for ovarian cancer and check for recurrence. Elevated levels can also be seen in other cancers (endometrial, fallopian tube, lung, breast, GI tract) and benign conditions like endometriosis, fibroids, menstruation, and pelvic inflammatory disease.",
  AFP: "Alpha-Fetoprotein (AFP) is a protein normally produced by a fetus. In adults, elevated AFP levels can indicate liver cancer (hepatocellular carcinoma) or germ cell tumors of the ovaries or testicles. It is used to help diagnose liver cancer and monitor response to treatment.",
  HCG: "Human Chorionic Gonadotropin (HCG) is a hormone typically produced during pregnancy, but it can also be a tumor marker for germ cell tumors of the ovaries and testicles, as well as gestational trophoblastic disease. It is used to help diagnose these conditions and monitor treatment response.",
  LDH: "Lactate Dehydrogenase (LDH) is an enzyme found in almost all body tissues. It is released into the blood when cells are damaged or destroyed. As a tumor marker, it is used to assess the prognosis and monitor treatment for certain cancers, such as germ cell tumors, lymphoma, leukemia, melanoma, and neuroblastoma.",
  "CA 15-3":
    "CA 15-3 (Cancer Antigen 15-3) is a tumor marker used primarily to monitor the effectiveness of treatment for breast cancer and to detect recurrence. It can also be elevated in other cancers and benign conditions.",
  "CA 27-29":
    "CA 27-29 (Cancer Antigen 27-29) is a tumor marker similar to CA 15-3, predominantly used to monitor breast cancer. It helps track disease progression or recurrence in patients with diagnosed breast cancer.",
  "CYFRA 21-1":
    "CYFRA 21-1 (Cytokeratin Fragment 21-1) is a tumor marker primarily used for non-small cell lung cancer (NSCLC). It aids in monitoring treatment response and detecting recurrence, and can also be elevated in other cancers.",
  NSE: "NSE (Neuron-Specific Enolase) is a tumor marker used mainly for small cell lung cancer (SCLC) and neuroendocrine tumors. It helps in assessing disease stage, monitoring treatment efficacy, and detecting recurrence.",
  SCC: "SCC (Squamous Cell Carcinoma Antigen) is a tumor marker used for monitoring squamous cell carcinomas, particularly those of the lung, cervix, head and neck, and esophagus. It can help in assessing treatment response and detecting recurrence.",
  PROGRP:
    "PROGRP (Pro-gastrin-releasing peptide) is a tumor marker primarily used for small cell lung cancer (SCLC). It is often more specific than NSE for SCLC and can be used for diagnosis, staging, and monitoring treatment.",
  HE4: "HE4 (Human Epididymis Protein 4) is a tumor marker predominantly used in conjunction with CA 125 for monitoring ovarian cancer, especially to predict the risk of malignancy in women with pelvic masses (ROMA algorithm) and to detect recurrence.",
  THYROGLOBULIN:
    "Thyroglobulin is a protein produced by the thyroid gland. It is used as a tumor marker primarily to monitor patients with differentiated thyroid cancer (papillary and follicular) after thyroidectomy, to detect residual disease or recurrence.",
  CALCITONIN:
    "Calcitonin is a hormone produced by the thyroid gland. It is a tumor marker for medullary thyroid carcinoma (MTC), used for diagnosis, staging, and monitoring recurrence. Elevated levels can also indicate C-cell hyperplasia.",
  "CHROMOGRANIN A":
    "Chromogranin A (CgA) is a protein released by neuroendocrine cells. It is a general tumor marker for neuroendocrine tumors (NETs), aiding in diagnosis, prognosis, and monitoring treatment response across various NET types.",
  B2M: "Beta-2 Microglobulin (B2M) is a protein found on the surface of most cells. Elevated levels in blood or urine can indicate certain lymphomas, multiple myeloma, and kidney disease. It's used as a prognostic marker and to monitor disease activity in these conditions.",
  "CA 72-4":
    "CA 72-4 (Cancer Antigen 72-4) is a tumor marker primarily used for gastric (stomach) cancer, and less commonly for ovarian and colorectal cancers. It helps in monitoring treatment efficacy and detecting recurrence, especially in gastric cancer.",
  DCP: "DCP (Des-gamma-carboxyprothrombin), also known as PIVKA-II, is an abnormal prothrombin protein. It is a tumor marker for hepatocellular carcinoma (HCC), particularly useful in diagnosing HCC in patients with chronic liver disease and for monitoring recurrence.",
  "5-HIAA":
    "5-HIAA (5-hydroxyindoleacetic acid) is a breakdown product of serotonin. Elevated levels in urine can indicate carcinoid tumors, especially those in the gastrointestinal tract or lungs. It is used for diagnosis and monitoring of carcinoid syndrome.",
  TG: "Thyroglobulin (TG) is a protein produced by the thyroid gland. It is used as a tumor marker primarily to monitor patients with differentiated thyroid cancer (papillary and follicular) after thyroidectomy, to detect residual disease or recurrence.",
};

const BIOMARKER_DESCRIPTION_ALIASES: Record<string, string> = {
  FPSA: "FREE PSA",
  "BETA-HCG": "HCG",
  "PIVKA-II": "DCP",
  "BETA-2 MICROGLOBULIN": "B2M",
  "SCC-AG": "SCC",
};

const KNOWN_BIOMARKER_NAMES = new Set<string>([
  ...Object.keys(BIOMARKER_REFERENCE_RANGES),
  ...Object.keys(BIOMARKER_DESCRIPTIONS),
]);

const NORMALISED_WHITELIST = new Set(
  RAW_DYNAMIC_BIOMARKERS.map((value) => normalizeBiomarkerName(value)),
);
const NORMALISED_IHC = new Set(
  RAW_IHC_EXCLUSIONS.map((value) => normalizeBiomarkerName(value)),
);
const NORMALISED_GENETIC_HINTS = RAW_GENETIC_HINTS.map((value) =>
  normalizeBiomarkerName(value),
);

export const DYNAMIC_BIOMARKER_WHITELIST = [...NORMALISED_WHITELIST];

export function getBiomarkerReferenceRange(
  name: string,
): BiomarkerReferenceRange | null {
  const normalised = normalizeBiomarkerName(name);
  return BIOMARKER_REFERENCE_RANGES[normalised] || null;
}

export function getBiomarkerDescription(name: string): string | null {
  const normalised = normalizeBiomarkerName(name);
  const canonical = Object.hasOwn(BIOMARKER_DESCRIPTIONS, normalised)
    ? normalised
    : BIOMARKER_DESCRIPTION_ALIASES[normalised];
  if (!canonical) {
    return null;
  }
  return BIOMARKER_DESCRIPTIONS[canonical] || null;
}

export function normalizeBiomarkerName(name: string): string {
  let normalised = name
    .trim()
    .toUpperCase()
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ");

  normalised = normalizeCaMarker(normalised)
    .replace(/^CYFRA\s*21[\s-]?1$/, "CYFRA 21-1")
    .replace(/^BETA\s*HCG$/, "BETA-HCG")
    .replace(/^BETA\s*2\s*MICROGLOBULIN$/, "BETA-2 MICROGLOBULIN");

  return normalised;
}

export function isTrendableBiomarker(name: string): boolean {
  const normalised = normalizeBiomarkerName(name);
  if (!NORMALISED_WHITELIST.has(normalised)) {
    return false;
  }
  if (NORMALISED_IHC.has(normalised)) {
    return false;
  }
  if (/^CD\d+/.test(normalised) || /^CK\d+/.test(normalised)) {
    return false;
  }
  return !isGeneticMarker(normalised);
}

function isGeneticMarker(name: string): boolean {
  for (const hint of NORMALISED_GENETIC_HINTS) {
    if (name.includes(hint)) {
      return true;
    }
  }
  if (/\b[pc]\.[A-Z]\d+[A-Z=>?]/.test(name)) {
    return true;
  }
  return false;
}

function normalizeCaMarker(name: string): string {
  if (!name.startsWith("CA")) {
    return name;
  }

  const contiguousDigitsMatch = name.match(/^CA\s*(\d+)$/);
  if (contiguousDigitsMatch) {
    const digits = contiguousDigitsMatch[1];
    if (!digits) {
      return name;
    }
    const spaced = `CA ${digits}`;
    if (KNOWN_BIOMARKER_NAMES.has(spaced)) {
      return spaced;
    }
    for (let i = 1; i < digits.length; i += 1) {
      const hyphenCandidate = `CA ${digits.slice(0, i)}-${digits.slice(i)}`;
      if (KNOWN_BIOMARKER_NAMES.has(hyphenCandidate)) {
        return hyphenCandidate;
      }
    }
    return spaced;
  }

  const separatedMatch = name.match(/^CA\s*(\d+)[\s-]+(\d+)$/);
  if (separatedMatch) {
    return `CA ${separatedMatch[1]}-${separatedMatch[2]}`;
  }

  return name;
}
