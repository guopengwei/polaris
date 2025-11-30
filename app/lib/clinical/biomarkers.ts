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
  CEA: "Carcinoembryonic Antigen (CEA) is a protein found in the blood of some people with cancer. It is most often used to monitor colorectal cancer treatment and recurrence, but can also be elevated in cancers of the breast, lung, and pancreas, as well as in non-cancerous conditions like smoking, infection, and inflammatory bowel disease.",
  "CA 19-9":
    "CA 19-9 (carbohydrate antigen 19-9) is a protein used as a tumor marker, primarily for pancreatic cancer, but also in the management of other gastrointestinal and non-gastrointestinal cancers. It is a blood test that helps track how well a treatment is working, if the cancer has returned, and can help with prognosis, though it is not a standalone diagnostic tool because high levels can also be caused by benign conditions like gallstones, pancreatitis, and liver disease.",
  "CA 125":
    "CA 125 (Cancer Antigen 125) is a protein found in the blood. It is primarily used to monitor treatment for ovarian cancer and check for recurrence. Elevated levels can also be seen in other cancers (endometrial, fallopian tube, lung, breast, GI tract) and benign conditions like endometriosis, fibroids, menstruation, and pelvic inflammatory disease.",
  AFP: "Alpha-Fetoprotein (AFP) is a protein normally produced by a fetus. In adults, elevated AFP levels can indicate liver cancer (hepatocellular carcinoma) or germ cell tumors of the ovaries or testicles. It is used to help diagnose liver cancer and monitor response to treatment.",
  HCG: "Human Chorionic Gonadotropin (HCG) is a hormone typically produced during pregnancy, but it can also be a tumor marker for germ cell tumors of the ovaries and testicles, as well as gestational trophoblastic disease. It is used to help diagnose these conditions and monitor treatment response.",
  LDH: "Lactate Dehydrogenase (LDH) is an enzyme found in almost all body tissues. It is released into the blood when cells are damaged or destroyed. As a tumor marker, it is used to assess the prognosis and monitor treatment for certain cancers, such as germ cell tumors, lymphoma, leukemia, melanoma, and neuroblastoma.",
};

export function getBiomarkerReferenceRange(
  name: string,
): BiomarkerReferenceRange | null {
  const normalised = normalizeBiomarkerName(name);
  return BIOMARKER_REFERENCE_RANGES[normalised] || null;
}

export function getBiomarkerDescription(name: string): string | null {
  const normalised = normalizeBiomarkerName(name);
  return BIOMARKER_DESCRIPTIONS[normalised] || null;
}

export function normalizeBiomarkerName(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^CA\s*(\d+)[\s-]?(\d+)$/, (_match, a, b) => `CA ${a}-${b}`)
    .replace(/^CYFRA\s*21[\s-]?1$/, "CYFRA 21-1")
    .replace(/^BETA\s*HCG$/, "BETA-HCG")
    .replace(/^BETA\s*2\s*MICROGLOBULIN$/, "BETA-2 MICROGLOBULIN");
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
