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
