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
  "MMR",
  "DMMR",
  "PMMR",
  "MLH1",
  "MSH2",
  "MSH6",
  "PMS2",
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
  // Tumor Markers - Prostate
  PSA: { min: 0, max: 4.0, unit: "ng/mL" },
  "FREE PSA": { min: 0, max: 4.0, unit: "ng/mL" },
  FPSA: { min: 0, max: 4.0, unit: "ng/mL" },

  // Tumor Markers - Gastrointestinal
  CEA: { min: 0, max: 3.0, unit: "ng/mL" },
  "CA 19-9": { min: 0, max: 37, unit: "U/mL" },
  "CA 72-4": { min: 0, max: 6.9, unit: "U/mL" },
  DCP: { min: 0, max: 40, unit: "mAU/mL" },
  "PIVKA-II": { min: 0, max: 40, unit: "mAU/mL" },

  // Tumor Markers - Gynecologic
  "CA 125": { min: 0, max: 35, unit: "U/mL" },
  HE4: { min: 0, max: 150, unit: "pmol/L" },

  // Tumor Markers - Breast
  "CA 15-3": { min: 0, max: 30, unit: "U/mL" },
  "CA 27-29": { min: 0, max: 38, unit: "U/mL" },

  // Tumor Markers - Germ Cell
  AFP: { min: 0, max: 10, unit: "ng/mL" },
  HCG: { min: 0, max: 5, unit: "mIU/mL" },
  "BETA-HCG": { min: 0, max: 5, unit: "mIU/mL" },

  // Tumor Markers - Lung
  "CYFRA 21-1": { min: 0, max: 3.3, unit: "ng/mL" },
  NSE: { min: 0, max: 16.3, unit: "ng/mL" },
  SCC: { min: 0, max: 1.5, unit: "ng/mL" },
  "SCC-AG": { min: 0, max: 1.5, unit: "ng/mL" },
  PROGRP: { min: 0, max: 50, unit: "pg/mL" },

  // Tumor Markers - Neuroendocrine
  "CHROMOGRANIN A": { min: 0, max: 100, unit: "ng/mL" },
  "5-HIAA": { min: 2, max: 8, unit: "mg/24h" },
  CALCITONIN: { min: 0, max: 10, unit: "pg/mL" },

  // Tumor Markers - Thyroid
  THYROGLOBULIN: { min: 1.4, max: 78, unit: "ng/mL" },
  TG: { min: 1.4, max: 78, unit: "ng/mL" },

  // Tumor Markers - Hematologic
  B2M: { min: 0, max: 2.5, unit: "mg/L" },
  "BETA-2 MICROGLOBULIN": { min: 0, max: 2.5, unit: "mg/L" },
  LDH: { min: 140, max: 280, unit: "U/L" },

  // Complete Blood Count (CBC)
  WBC: { min: 4.5, max: 11.0, unit: "×10⁹/L" },
  "WHITE BLOOD CELL COUNT": { min: 4.5, max: 11.0, unit: "×10⁹/L" },
  RBC: { min: 4.5, max: 5.9, unit: "×10¹²/L" }, // Male range
  "RED BLOOD CELL COUNT": { min: 4.5, max: 5.9, unit: "×10¹²/L" },
  HEMOGLOBIN: { min: 130, max: 170, unit: "g/L" }, // Male range
  HGB: { min: 130, max: 170, unit: "g/L" },
  HB: { min: 130, max: 170, unit: "g/L" },
  HEMATOCRIT: { min: 40, max: 52, unit: "%" }, // Male range
  HCT: { min: 40, max: 52, unit: "%" },
  MCV: { min: 80, max: 100, unit: "fL" },
  MCH: { min: 27, max: 33, unit: "pg" },
  MCHC: { min: 320, max: 360, unit: "g/L" },
  RDW: { min: 11.5, max: 14.5, unit: "%" },
  PLATELET: { min: 150, max: 400, unit: "×10⁹/L" },
  "PLATELET COUNT": { min: 150, max: 400, unit: "×10⁹/L" },
  PLT: { min: 150, max: 400, unit: "×10⁹/L" },
  MPV: { min: 7.5, max: 11.5, unit: "fL" },

  // White Blood Cell Differential
  NEUTROPHILS: { min: 2.0, max: 7.5, unit: "×10⁹/L" },
  "NEUTROPHIL COUNT": { min: 2.0, max: 7.5, unit: "×10⁹/L" },
  LYMPHOCYTES: { min: 1.0, max: 4.0, unit: "×10⁹/L" },
  "LYMPHOCYTE COUNT": { min: 1.0, max: 4.0, unit: "×10⁹/L" },
  MONOCYTES: { min: 0.2, max: 1.0, unit: "×10⁹/L" },
  "MONOCYTE COUNT": { min: 0.2, max: 1.0, unit: "×10⁹/L" },
  EOSINOPHILS: { min: 0.0, max: 0.5, unit: "×10⁹/L" },
  "EOSINOPHIL COUNT": { min: 0.0, max: 0.5, unit: "×10⁹/L" },
  BASOPHILS: { min: 0.0, max: 0.2, unit: "×10⁹/L" },
  "BASOPHIL COUNT": { min: 0.0, max: 0.2, unit: "×10⁹/L" },
  ANC: { min: 1.5, max: 7.5, unit: "×10⁹/L" },
  "ABSOLUTE NEUTROPHIL COUNT": { min: 1.5, max: 7.5, unit: "×10⁹/L" },

  // Metabolic Panel - Electrolytes
  SODIUM: { min: 136, max: 145, unit: "mmol/L" },
  NA: { min: 136, max: 145, unit: "mmol/L" },
  POTASSIUM: { min: 3.5, max: 5.0, unit: "mmol/L" },
  K: { min: 3.5, max: 5.0, unit: "mmol/L" },
  CHLORIDE: { min: 98, max: 107, unit: "mmol/L" },
  CL: { min: 98, max: 107, unit: "mmol/L" },
  BICARBONATE: { min: 22, max: 29, unit: "mmol/L" },
  CO2: { min: 22, max: 29, unit: "mmol/L" },
  CALCIUM: { min: 2.2, max: 2.6, unit: "mmol/L" },
  CA: { min: 2.2, max: 2.6, unit: "mmol/L" },
  MAGNESIUM: { min: 0.7, max: 1.0, unit: "mmol/L" },
  MG: { min: 0.7, max: 1.0, unit: "mmol/L" },
  PHOSPHATE: { min: 0.8, max: 1.5, unit: "mmol/L" },
  PHOSPHORUS: { min: 0.8, max: 1.5, unit: "mmol/L" },

  // Metabolic Panel - Kidney Function
  CREATININE: { min: 62, max: 106, unit: "µmol/L" }, // Male range
  BUN: { min: 2.5, max: 7.1, unit: "mmol/L" },
  UREA: { min: 2.5, max: 7.1, unit: "mmol/L" },
  "UREA NITROGEN": { min: 2.5, max: 7.1, unit: "mmol/L" },
  "BUN/CREATININE RATIO": { min: 10, max: 20, unit: "" },
  eGFR: { min: 90, max: 999, unit: "mL/min/1.73m²" },
  "ESTIMATED GFR": { min: 90, max: 999, unit: "mL/min/1.73m²" },

  // Metabolic Panel - Liver Function
  ALT: { min: 7, max: 56, unit: "U/L" },
  "ALANINE AMINOTRANSFERASE": { min: 7, max: 56, unit: "U/L" },
  SGPT: { min: 7, max: 56, unit: "U/L" },
  AST: { min: 10, max: 40, unit: "U/L" },
  "ASPARTATE AMINOTRANSFERASE": { min: 10, max: 40, unit: "U/L" },
  SGOT: { min: 10, max: 40, unit: "U/L" },
  ALP: { min: 40, max: 130, unit: "U/L" },
  "ALKALINE PHOSPHATASE": { min: 40, max: 130, unit: "U/L" },
  GGT: { min: 8, max: 61, unit: "U/L" },
  "GAMMA-GLUTAMYL TRANSFERASE": { min: 8, max: 61, unit: "U/L" },
  BILIRUBIN: { min: 0, max: 21, unit: "µmol/L" },
  "TOTAL BILIRUBIN": { min: 0, max: 21, unit: "µmol/L" },
  "DIRECT BILIRUBIN": { min: 0, max: 5, unit: "µmol/L" },
  "INDIRECT BILIRUBIN": { min: 0, max: 16, unit: "µmol/L" },
  ALBUMIN: { min: 35, max: 50, unit: "g/L" },
  "TOTAL PROTEIN": { min: 60, max: 80, unit: "g/L" },
  PROTEIN: { min: 60, max: 80, unit: "g/L" },
  GLOBULIN: { min: 20, max: 35, unit: "g/L" },
  "A/G RATIO": { min: 1.0, max: 2.5, unit: "" },

  // Metabolic Panel - Glucose & Diabetes
  GLUCOSE: { min: 3.9, max: 5.6, unit: "mmol/L" },
  "FASTING GLUCOSE": { min: 3.9, max: 5.6, unit: "mmol/L" },
  "RANDOM GLUCOSE": { min: 3.9, max: 7.8, unit: "mmol/L" },
  HBA1C: { min: 4.0, max: 5.6, unit: "%" },
  "HEMOGLOBIN A1C": { min: 4.0, max: 5.6, unit: "%" },
  "GLYCATED HEMOGLOBIN": { min: 4.0, max: 5.6, unit: "%" },

  // Lipid Panel
  CHOLESTEROL: { min: 0, max: 5.2, unit: "mmol/L" },
  "TOTAL CHOLESTEROL": { min: 0, max: 5.2, unit: "mmol/L" },
  LDL: { min: 0, max: 3.4, unit: "mmol/L" },
  "LDL CHOLESTEROL": { min: 0, max: 3.4, unit: "mmol/L" },
  HDL: { min: 1.0, max: 999, unit: "mmol/L" }, // Higher is better
  "HDL CHOLESTEROL": { min: 1.0, max: 999, unit: "mmol/L" },
  TRIGLYCERIDES: { min: 0, max: 1.7, unit: "mmol/L" },
  "CHOLESTEROL/HDL RATIO": { min: 0, max: 5.0, unit: "" },
  "LDL/HDL RATIO": { min: 0, max: 3.5, unit: "" },

  // Coagulation
  PT: { min: 11, max: 13.5, unit: "seconds" },
  "PROTHROMBIN TIME": { min: 11, max: 13.5, unit: "seconds" },
  INR: { min: 0.8, max: 1.2, unit: "" },
  PTT: { min: 25, max: 35, unit: "seconds" },
  APTT: { min: 25, max: 35, unit: "seconds" },
  "ACTIVATED PARTIAL THROMBOPLASTIN TIME": {
    min: 25,
    max: 35,
    unit: "seconds",
  },
  FIBRINOGEN: { min: 2.0, max: 4.0, unit: "g/L" },
  "D-DIMER": { min: 0, max: 0.5, unit: "mg/L" },

  // Thyroid Function
  TSH: { min: 0.4, max: 4.0, unit: "mIU/L" },
  "THYROID STIMULATING HORMONE": { min: 0.4, max: 4.0, unit: "mIU/L" },
  "FREE T4": { min: 12, max: 22, unit: "pmol/L" },
  FT4: { min: 12, max: 22, unit: "pmol/L" },
  "FREE T3": { min: 3.1, max: 6.8, unit: "pmol/L" },
  FT3: { min: 3.1, max: 6.8, unit: "pmol/L" },
  "TOTAL T4": { min: 66, max: 181, unit: "nmol/L" },
  "TOTAL T3": { min: 1.3, max: 3.1, unit: "nmol/L" },

  // Iron Studies
  IRON: { min: 10, max: 30, unit: "µmol/L" },
  "SERUM IRON": { min: 10, max: 30, unit: "µmol/L" },
  FERRITIN: { min: 30, max: 400, unit: "µg/L" }, // Male range
  TIBC: { min: 45, max: 72, unit: "µmol/L" },
  "TOTAL IRON BINDING CAPACITY": { min: 45, max: 72, unit: "µmol/L" },
  "TRANSFERRIN SATURATION": { min: 20, max: 50, unit: "%" },
  TRANSFERRIN: { min: 2.0, max: 3.6, unit: "g/L" },

  // Vitamins
  "VITAMIN B12": { min: 200, max: 900, unit: "pmol/L" },
  B12: { min: 200, max: 900, unit: "pmol/L" },
  FOLATE: { min: 7, max: 45, unit: "nmol/L" },
  "FOLIC ACID": { min: 7, max: 45, unit: "nmol/L" },
  "VITAMIN D": { min: 50, max: 250, unit: "nmol/L" },
  "25-OH VITAMIN D": { min: 50, max: 250, unit: "nmol/L" },
  "VITAMIN D3": { min: 50, max: 250, unit: "nmol/L" },

  // Cardiac Markers
  TROPONIN: { min: 0, max: 0.04, unit: "µg/L" },
  "TROPONIN I": { min: 0, max: 0.04, unit: "µg/L" },
  "TROPONIN T": { min: 0, max: 0.01, unit: "µg/L" },
  CK: { min: 40, max: 200, unit: "U/L" },
  "CREATINE KINASE": { min: 40, max: 200, unit: "U/L" },
  "CK-MB": { min: 0, max: 25, unit: "U/L" },
  BNP: { min: 0, max: 100, unit: "pg/mL" },
  "NT-PROBNP": { min: 0, max: 125, unit: "pg/mL" },

  // Inflammatory Markers
  CRP: { min: 0, max: 10, unit: "mg/L" },
  "C-REACTIVE PROTEIN": { min: 0, max: 10, unit: "mg/L" },
  "HS-CRP": { min: 0, max: 3, unit: "mg/L" },
  ESR: { min: 0, max: 20, unit: "mm/hr" }, // Male range
  "ERYTHROCYTE SEDIMENTATION RATE": { min: 0, max: 20, unit: "mm/hr" },

  // Immunoglobulins
  IGG: { min: 7.0, max: 16.0, unit: "g/L" },
  IGA: { min: 0.7, max: 4.0, unit: "g/L" },
  IGM: { min: 0.4, max: 2.3, unit: "g/L" },
  IGE: { min: 0, max: 100, unit: "IU/mL" },

  // Hormones
  CORTISOL: { min: 140, max: 690, unit: "nmol/L" }, // Morning
  TESTOSTERONE: { min: 10, max: 35, unit: "nmol/L" }, // Male
  "FREE TESTOSTERONE": { min: 0.2, max: 0.6, unit: "nmol/L" }, // Male
  ESTRADIOL: { min: 40, max: 160, unit: "pmol/L" }, // Male
  PROLACTIN: { min: 86, max: 324, unit: "mIU/L" }, // Male
  FSH: { min: 1.5, max: 12.4, unit: "IU/L" }, // Male
  LH: { min: 1.7, max: 8.6, unit: "IU/L" }, // Male
  DHEA: { min: 2.2, max: 15.2, unit: "µmol/L" },
  "DHEA-S": { min: 2.2, max: 15.2, unit: "µmol/L" },

  // Urinalysis
  "URINE PROTEIN": { min: 0, max: 0.15, unit: "g/24h" },
  "URINE ALBUMIN": { min: 0, max: 30, unit: "mg/24h" },
  "URINE CREATININE": { min: 8.8, max: 17.7, unit: "mmol/24h" },
  "ALBUMIN/CREATININE RATIO": { min: 0, max: 3.0, unit: "mg/mmol" },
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
  eGFR: "Estimated glomerular filtration rate (eGFR) is a measure of kidney filtration.",
  // Genetic Mutations & Alterations
  EGFR: "Epidermal Growth Factor Receptor (EGFR) is a protein on the surface of cells that binds to epidermal growth factor, causing the cells to grow and divide. Mutations in the EGFR gene can lead to uncontrolled cell growth and are common in certain cancers, particularly non-small cell lung cancer (NSCLC). Targeted therapies (EGFR inhibitors) are often effective against tumors with these specific mutations.",
  KRAS: "KRAS is a gene that acts as an on/off switch for cell signaling. Mutations in KRAS cause the switch to be permanently 'on,' leading to uncontrolled cell proliferation. KRAS mutations are common in pancreatic, colorectal, and lung cancers. While historically difficult to target, newer therapies like KRAS G12C inhibitors are now available for specific mutations.",
  NRAS: "NRAS is a gene belonging to the RAS family, similar to KRAS. Mutations in NRAS are most commonly found in melanoma and acute myeloid leukemia (AML), as well as some colorectal and thyroid cancers. These mutations drive cancer cell growth and survival.",
  HRAS: "HRAS is another member of the RAS oncogene family. Mutations in HRAS are less common than KRAS or NRAS but are found in bladder, thyroid, and head and neck cancers. They lead to constitutive activation of signaling pathways promoting cell growth.",
  BRAF: "BRAF is a gene that makes a protein involved in cell growth signaling. Mutations in the BRAF gene, most notably V600E, are found in a significant percentage of melanomas, thyroid cancers, and colorectal cancers. BRAF inhibitors are a type of targeted therapy used to treat cancers with specific BRAF mutations, often in combination with MEK inhibitors.",
  ALK: "Anaplastic Lymphoma Kinase (ALK) is a gene that can undergo rearrangement (fusion) with other genes, creating an abnormal protein that drives cancer cell growth. ALK rearrangements are found in a subset of non-small cell lung cancers (NSCLC) and some lymphomas. ALK inhibitors are highly effective targeted therapies for ALK-positive cancers.",
  ROS1: "ROS1 is a gene that, when rearranged (fused) with another gene, can drive cancer growth. ROS1 rearrangements are found in about 1-2% of non-small cell lung cancers (NSCLC). ROS1-positive tumors typically respond well to specific tyrosine kinase inhibitors (TKIs).",
  RET: "RET is a proto-oncogene that can be activated by mutation or rearrangement. RET fusions are found in some non-small cell lung cancers and papillary thyroid cancers, while point mutations are common in medullary thyroid cancer. Selective RET inhibitors are available for treating RET-altered cancers.",
  NTRK: "Neurotrophic Tyrosine Receptor Kinase (NTRK) gene fusions occur when a piece of an NTRK gene breaks off and joins with another gene. This leads to abnormal proteins that promote cancer cell growth. These fusions are rare but can occur in many different tumor types ('tumor-agnostic'). TRK inhibitors are effective treatments for NTRK fusion-positive solid tumors.",
  MET: "MET is a gene encoding a receptor tyrosine kinase. Alterations such as MET exon 14 skipping mutations or MET amplification can drive cancer growth, particularly in non-small cell lung cancer (NSCLC). Targeted therapies against MET are available for patients with these specific alterations.",
  ERBB2:
    "ERBB2, commonly known as HER2, is a gene that encodes a growth-promoting protein. Amplification or overexpression of this gene leads to aggressive cancer growth. It is a key biomarker in breast and gastric cancers. Anti-HER2 therapies (e.g., trastuzumab) target these cells.",
  "HER2 AMPLIFICATION":
    "HER2 Amplification refers to having too many copies of the HER2 gene, leading to overexpression of the HER2 protein. This drives rapid cancer cell growth. It is a critical biomarker for determining eligibility for HER2-targeted therapies in breast, gastric, and other cancers.",
  BRCA1:
    "BRCA1 (BReast CAncer gene 1) is a tumor suppressor gene. Germline mutations increase the risk of breast, ovarian, and other cancers. Somatic (tumor-only) mutations can also occur. Cancers with BRCA1 mutations often have defects in DNA repair and may respond to PARP inhibitors.",
  BRCA2:
    "BRCA2 (BReast CAncer gene 2) is a tumor suppressor gene similar to BRCA1. Mutations in BRCA2 increase the risk of developing breast, ovarian, prostate, and pancreatic cancers. Like BRCA1-mutated tumors, those with BRCA2 mutations are often sensitive to PARP inhibitors due to homologous recombination deficiency.",
  PIK3CA:
    "PIK3CA is a gene that encodes a subunit of the PI3K enzyme, involved in cell growth and survival. Mutations in PIK3CA are common in breast, colorectal, and endometrial cancers. These mutations can stimulate cancer growth and resistance to hormonal therapies. PI3K inhibitors target this pathway.",
  PTEN: "PTEN is a tumor suppressor gene that acts as a brake on the PI3K/AKT pathway. Loss or mutation of PTEN leads to uncontrolled cell growth and is found in many cancers, including glioblastoma, endometrial, prostate, and breast cancers.",
  TP53: "TP53 is the most frequently mutated gene in human cancer. It encodes the p53 protein, often called the 'guardian of the genome,' which helps prevent tumor formation. Mutations in TP53 are found in a wide variety of cancers and are often associated with more aggressive disease and poor prognosis.",
  ATM: "ATM is a gene involved in repairing damaged DNA. Mutations in ATM can increase cancer risk and are found in some leukemias, lymphomas, and solid tumors. Tumors with ATM deficiency may be more sensitive to certain therapies that target DNA repair defects, such as PARP inhibitors.",
  IDH1: "IDH1 (Isocitrate Dehydrogenase 1) mutations are found in gliomas, acute myeloid leukemia (AML), and cholangiocarcinoma. These mutations produce an abnormal metabolite (2-HG) that blocks normal cell differentiation and promotes tumorigenesis. Targeted IDH1 inhibitors are available.",
  IDH2: "IDH2 mutations are functionally similar to IDH1 mutations but occur in a different enzyme. They are primarily found in acute myeloid leukemia (AML) and gliomas. Targeted inhibitors for IDH2-mutated cancers are used in treatment.",
  FGFR2:
    "Fibroblast Growth Factor Receptor 2 (FGFR2) alterations (fusions or mutations) are found in intrahepatic cholangiocarcinoma (bile duct cancer) and some gastric cancers. These alterations drive cell proliferation. FGFR inhibitors are used to treat tumors with these specific genetic changes.",
  FGFR3:
    "FGFR3 alterations, particularly mutations and fusions, are common in urothelial (bladder) cancer. They lead to constant activation of the receptor, promoting tumor growth. Targeted FGFR inhibitors are approved for treating FGFR3-altered bladder cancer.",
  KIT: "KIT (c-KIT) is a gene that encodes a receptor tyrosine kinase. Mutations in KIT cause the receptor to be permanently active, driving cell growth. These mutations are hallmarks of Gastrointestinal Stromal Tumors (GIST) and are also found in some melanomas and leukemias. Tyrosine kinase inhibitors (like imatinib) are standard treatment.",
  PDGFRA:
    "PDGFRA mutations are often found in Gastrointestinal Stromal Tumors (GIST) that lack KIT mutations. They drive tumor growth similarly to KIT mutations. The specific type of PDGFRA mutation determines sensitivity to targeted therapies like imatinib or avapritinib.",
  TMB: "Tumor Mutational Burden (TMB) measures the total number of mutations found in the DNA of cancer cells. High TMB (TMB-H) suggests the tumor has many neoantigens, which may make it more visible to the immune system. TMB-H is a biomarker for potential response to immunotherapy (checkpoint inhibitors) across solid tumors.",
  MSI: "Microsatellite Instability (MSI) refers to changes in the length of repetitive DNA sequences (microsatellites) due to defective DNA repair. High MSI (MSI-H) indicates a deficiency in mismatch repair (dMMR) and is a strong predictor of response to immunotherapy in colorectal, endometrial, and other solid tumors.",
  // IHC & Other Markers
  ER: "Estrogen Receptor (ER) testing determines if breast cancer cells have receptors for the hormone estrogen. ER-positive cancers depend on estrogen to grow. This biomarker is essential for determining if hormonal therapy (e.g., tamoxifen, aromatase inhibitors) will be effective.",
  PR: "Progesterone Receptor (PR) testing is performed alongside ER testing in breast cancer. PR-positive cancers grow in response to progesterone. PR status, along with ER and HER2 status, helps classify breast cancer subtypes and guide treatment decisions.",
  HER2: "Human Epidermal Growth Factor Receptor 2 (HER2) is a protein that promotes cell growth. HER2 testing (by IHC or FISH) determines if cancer cells are making too much of this protein. HER2-positive breast and gastric cancers are treated with targeted anti-HER2 therapies.",
  "KI-67":
    "Ki-67 is a protein found in cells that are actively dividing. The Ki-67 index (expressed as a percentage) is a marker of cell proliferation. High Ki-67 levels indicate a fast-growing, aggressive tumor. It is commonly used in breast cancer, neuroendocrine tumors, and lymphomas to help determine prognosis and treatment aggressiveness.",
  "PD-L1":
    "Programmed Death-Ligand 1 (PD-L1) is a protein on some cancer cells that helps them hide from the immune system. PD-L1 testing measures the amount of this protein. High PD-L1 expression often indicates that the cancer may respond well to immunotherapy (PD-1/PD-L1 inhibitors).",
  AR: "Androgen Receptor (AR) is a protein that binds to androgens (male hormones). It is a key driver of prostate cancer growth. AR signaling is the target of androgen deprivation therapy (ADT) and next-generation anti-androgens in prostate cancer treatment.",
  "TTF-1":
    "Thyroid Transcription Factor-1 (TTF-1) is a protein used in immunohistochemistry to distinguish lung adenocarcinomas and thyroid tumors from other cancer types. Positivity supports a diagnosis of lung or thyroid origin.",
  GATA3:
    "GATA3 is a transcription factor used as an immunohistochemical marker. It is highly sensitive for breast cancer and urothelial carcinoma, helping pathologists determine the origin of a tumor (e.g., confirming a metastasis is from the breast).",
  PAX8: "PAX8 is a transcription factor used to identify tumors originating from the kidney (renal cell carcinoma), thyroid, ovary, or endometrium. It helps distinguish these tumors from those of lung, breast, or GI origin.",
  WT1: "WT1 (Wilms Tumor 1) is a protein used as a marker for certain tumors. It is positive in Wilms tumor, mesothelioma, and some ovarian cancers. It helps pathologists distinguish mesothelioma from lung adenocarcinoma.",
  S100: "S100 proteins are used as markers for cells derived from the neural crest. S100 staining is commonly used to identify melanoma and nerve sheath tumors (like schwannomas), though it can be positive in other tumor types as well.",
  CK7: "Cytokeratin 7 (CK7) is a protein found in the glandular epithelium of many organs. It is commonly positive in cancers of the lung, breast, ovary, and thyroid, but usually negative in colorectal and prostate cancers. It is often used in a panel with CK20 to determine the primary site of a cancer.",
  CK20: "Cytokeratin 20 (CK20) is a protein found in the gastrointestinal tract and urothelium. It is commonly positive in colorectal and Merkel cell carcinomas. The CK7/CK20 profile helps distinguish between different types of adenocarcinomas (e.g., colorectal vs. lung).",
  CDX2: "CDX2 is a transcription factor critical for intestinal development. It is a highly sensitive and specific marker for colorectal cancer and other intestinal tumors. It is used to confirm if a metastasis originated from the GI tract.",
  P40: "p40 is a highly specific marker for squamous differentiation. It is used to distinguish squamous cell carcinoma (e.g., of the lung) from adenocarcinoma, which is crucial because the treatment for these two types of lung cancer differs significantly.",
  P63: "p63 is a protein used to identify squamous cell carcinomas and to highlight the basal cells in the prostate and breast. Loss of p63 staining in the prostate can help diagnose prostate cancer.",
  CD3: "CD3 is a marker found on all T-cells. It is used in the diagnosis of lymphomas to determine if the cancer originated from T-cells (T-cell lymphoma) versus B-cells.",
  CD20: "CD20 is a marker found on the surface of B-cells. It is used to diagnose B-cell lymphomas and leukemias. It is also the target for anti-CD20 monoclonal antibody therapies (e.g., rituximab).",
  CD117:
    "CD117 (c-KIT) is a marker used to identify Gastrointestinal Stromal Tumors (GIST), mast cell tumors, and some leukemias. Positivity typically indicates the tumor may respond to KIT inhibitors.",
  DOG1: "DOG1 (Discovered on GIST-1) is a highly sensitive and specific marker for Gastrointestinal Stromal Tumors (GIST). It is often used alongside CD117 to confirm a GIST diagnosis, especially in cases where CD117 is negative.",
  SYNAPTOPHYSIN:
    "Synaptophysin is a protein found in neuroendocrine cells. It is a broad-spectrum marker used to identify neuroendocrine tumors (e.g., carcinoid, small cell lung cancer) and neuronal tumors.",
  CHROMOGRANIN:
    "Chromogranin A is a major protein in neuroendocrine secretory granules. Immunohistochemical staining for Chromogranin is used to confirm the neuroendocrine nature of a tumor, often used in conjunction with Synaptophysin.",
  "HMB-45":
    "HMB-45 is a specific marker for melanocytes. It is used to diagnose melanoma and other melanocytic tumors. It is generally less sensitive but more specific than S100 for melanoma.",
  "MELAN-A":
    "Melan-A (MART-1) is a protein found in melanocytes. It is a sensitive marker used to identify melanoma and other steroid hormone-producing tumors.",
  // Additional Diagnostic & Prognostic IHCs
  P16: "p16 (IHC) is a protein often overexpressed in HPV-driven cancers (e.g., cervical, oropharyngeal squamous cell carcinoma) due to Rb inactivation. Diffuse strong p16 staining is a surrogate marker for high-risk HPV infection. Conversely, loss of p16 staining can be seen in some melanomas and mesotheliomas.",
  SOX10:
    "SOX10 is a transcription factor used as a highly sensitive marker for melanoma and tumors of neural crest origin (e.g., schwannoma). It is also positive in some breast and salivary gland cancers.",
  "PAN-CYTOKERATIN":
    "Pan-Cytokeratin (e.g., AE1/AE3) is a cocktail of antibodies used to identify carcinomas (epithelial cancers). It differentiates them from sarcomas, lymphomas, and melanomas.",
  "CK5/6":
    "Cytokeratin 5/6 (CK5/6) is a high molecular weight cytokeratin. It is often positive in squamous cell carcinomas and mesotheliomas, and negative in lung adenocarcinomas, helping to distinguish between these types.",
  CD30: "CD30 is a marker found on the cells of classical Hodgkin lymphoma and Anaplastic Large Cell Lymphoma (ALCL). It is the target of the antibody-drug conjugate brentuximab vedotin.",
  CD45: "CD45 (Leukocyte Common Antigen, LCA) is a marker found on all nucleated white blood cells. It is used to distinguish lymphomas/leukemias (CD45+) from carcinomas and sarcomas (CD45-).",
  BCL2: "BCL2 is a protein that prevents apoptosis (programmed cell death). Overexpression is a hallmark of follicular lymphoma (due to t(14;18) translocation) and is also seen in other lymphomas and some solid tumors.",
  "CYCLIN D1":
    "Cyclin D1 is a protein that regulates the cell cycle. Overexpression is characteristic of Mantle Cell Lymphoma (due to t(11;14) translocation) and is also found in some breast cancers.",
  CALRETININ:
    "Calretinin is a calcium-binding protein used primarily to diagnose mesothelioma (where it is typically positive). It helps distinguish mesothelioma from lung adenocarcinoma.",
  "HEP PAR 1":
    "Hep Par 1 (Hepatocyte Paraffin 1) is a marker for hepatocytes. It is used to confirm hepatocellular carcinoma (liver cancer) and distinguish it from metastatic cancers to the liver.",
  CD31: "CD31 is a marker for endothelial cells (blood vessel lining). It is used to diagnose vascular tumors like angiosarcoma and Kaposi sarcoma.",
  CD34: "CD34 is a marker for hematopoietic stem cells and endothelial cells. It is a key marker for diagnosing Gastrointestinal Stromal Tumors (GIST), solitary fibrous tumors, and dermatofibrosarcoma protuberans (DFSP), as well as assessing blast count in leukemias.",
  "NKX3.1":
    "NKX3.1 is a prostate-specific homeobox protein. It is a highly sensitive and specific marker for identifying tumors of prostate origin, especially in metastatic settings.",
  CD10: "CD10 (CALLA) is a marker used in the subtyping of lymphomas (e.g., follicular lymphoma, Burkitt lymphoma) and leukemias. It is also positive in renal cell carcinoma and endometrial stromal sarcoma.",
  CD56: "CD56 (NCAM) is a marker for natural killer (NK) cells and neuroendocrine tissues. It is used to diagnose NK-cell lymphomas, multiple myeloma, and neuroendocrine tumors (e.g., small cell lung cancer).",
  VIMENTIN:
    "Vimentin is a protein found in mesenchymal cells. It is a general marker for sarcomas and melanomas, but can also be positive in some carcinomas (e.g., renal cell, endometrial). It is often used in a panel to determine tumor lineage.",
  DESMIN:
    "Desmin is a marker for muscle tissue. It is used to identify tumors of muscle origin, such as rhabdomyosarcoma and leiomyosarcoma.",
  // Cell Therapy Targets (CAR-T, ADCs, Bispecifics)
  CD19: "CD19 is a protein found on the surface of B-cells. It is a primary target for CAR-T cell therapies (e.g., axi-cel, tisagenlecleucel) and bispecific antibodies used to treat B-cell lymphomas and leukemias.",
  BCMA: "BCMA (B-cell Maturation Antigen) is a protein primarily found on plasma cells. It is a key target for CAR-T therapies and bispecific antibodies in the treatment of Multiple Myeloma.",
  CD22: "CD22 is a protein found on the surface of mature B-cells. It is targeted by antibody-drug conjugates (e.g., inotuzumab ozogamicin) and CAR-T therapies for acute lymphoblastic leukemia (ALL).",
  CD33: "CD33 is a transmembrane receptor found on myeloid cells. It is a target for antibody-drug conjugates (e.g., gemtuzumab ozogamicin) used in the treatment of acute myeloid leukemia (AML).",
  CD38: "CD38 is a glycoprotein found on the surface of many immune cells, especially plasma cells. It is the target of monoclonal antibodies (e.g., daratumumab, isatuximab) used to treat Multiple Myeloma.",
  CD123:
    "CD123 (IL-3 Receptor Alpha) is overexpressed in acute myeloid leukemia (AML) and blastic plasmacytoid dendritic cell neoplasm (BPDCN). It is a target for tagraxofusp and emerging CAR-T/bispecific therapies.",
  "B7-H3":
    "B7-H3 (CD276) is an immune checkpoint molecule overexpressed in many solid tumors (e.g., neuroblastoma, prostate, lung). It is a target for investigational antibody-drug conjugates and CAR-T therapies.",
  "B7-H7":
    "B7-H7 (HHLA2) is a newer immune checkpoint molecule found on antigen-presenting cells and some tumor cells. It is being investigated as a target for immunotherapy in cancers that may be negative for PD-L1.",
  "CLDN18.2":
    "Claudin 18.2 (CLDN18.2) is a tight junction protein normally restricted to the stomach lining but exposed in gastric and gastroesophageal junction cancers. It is a target for monoclonal antibodies (e.g., zolbetuximab) and CAR-T therapies.",
  EGFRvIII:
    "EGFRvIII is a mutated form of the EGFR protein that is constitutively active and specific to tumor cells, particularly in glioblastoma. It is a target for peptide vaccines and CAR-T cell therapies.",
  GD2: "GD2 is a disialoganglioside found on the surface of neuroblastoma cells and some other tumors. It is a target for monoclonal antibodies (e.g., dinutuximab) and CAR-T therapies in high-risk neuroblastoma.",
  GPC3: "Glypican-3 (GPC3) is a protein overexpressed in hepatocellular carcinoma (liver cancer) but absent in healthy liver. It is a promising target for CAR-T cell therapy in liver cancer.",
  MUC1: "MUC1 is a glycoprotein overexpressed in many adenocarcinomas (breast, lung, pancreatic). Tumor-associated MUC1 (TA-MUC1) has distinct glycosylation patterns, making it a specific target for CAR-T and other immunotherapies.",
  MSLN: "Mesothelin (MSLN) is a protein present on the surface of mesothelioma, ovarian, pancreatic, and lung cancer cells. It is a target for antibody-drug conjugates, CAR-T cells, and vaccines.",
  PSMA: "PSMA (Prostate-Specific Membrane Antigen) is a protein highly expressed in prostate cancer cells. It is a major target for radioligand therapy (e.g., Pluvicto) and diagnostic PET imaging.",
  ROR1: "ROR1 is a receptor tyrosine kinase normally found in the embryo but reactivated in many cancers (e.g., CLL, mantle cell lymphoma, breast, lung). It is a target for antibody-drug conjugates and CAR-T therapies.",
  // Additional Cancer Drivers & Alterations
  VHL: "VHL (Von Hippel-Lindau) is a tumor suppressor gene. Mutations in VHL are characteristic of clear cell renal cell carcinoma (kidney cancer) and Von Hippel-Lindau syndrome. Loss of VHL leads to angiogenesis (blood vessel formation) via the HIF pathway. HIF-2α inhibitors are approved for VHL-associated cancers.",
  RB1: "RB1 (Retinoblastoma 1) is a critical tumor suppressor gene that regulates the cell cycle. Loss of RB1 function allows uncontrolled cell division and is a hallmark of retinoblastoma, small cell lung cancer, and some triple-negative breast cancers.",
  CDKN2A:
    "CDKN2A is a tumor suppressor gene that encodes the p16 protein, a cell cycle regulator. Loss or mutation of CDKN2A promotes uncontrolled cell growth and is frequent in melanoma, pancreatic cancer, and lung cancer.",
  JAK2: "JAK2 (Janus Kinase 2) is a gene involved in signaling pathways that control blood cell production. The JAK2 V617F mutation is a primary driver in myeloproliferative neoplasms (MPNs) like polycythemia vera. JAK inhibitors are standard treatment.",
  FLT3: "FLT3 is a receptor tyrosine kinase. Mutations in FLT3 (ITD or TKD) are common in acute myeloid leukemia (AML) and are associated with aggressive disease. FLT3 inhibitors are often added to chemotherapy for patients with these mutations.",
  NPM1: "NPM1 (Nucleophosmin 1) is the most commonly mutated gene in acute myeloid leukemia (AML). NPM1-mutated AML generally has a better prognosis and responds well to chemotherapy, provided FLT3-ITD is not also present.",
  MYC: "MYC (c-Myc) is a proto-oncogene that regulates cell growth and metabolism. MYC amplification or rearrangement leads to aggressive tumor growth and is common in Burkitt lymphoma, neuroblastoma (N-Myc), and some breast and lung cancers.",
  SMAD4:
    "SMAD4 is a tumor suppressor gene in the TGF-beta signaling pathway. Loss of SMAD4 is frequently seen in pancreatic and colorectal cancers and is often associated with poorer prognosis and metastatic potential.",
  STK11:
    "STK11 (LKB1) is a tumor suppressor gene. Mutations are common in non-small cell lung cancer (NSCLC) and are often co-occurring with KRAS mutations. STK11 mutations are associated with 'cold' tumors that may respond poorly to immunotherapy alone.",
  KEAP1:
    "KEAP1 is a negative regulator of the NRF2 antioxidant pathway. Mutations in KEAP1 are found in non-small cell lung cancer (NSCLC) and often co-occur with KRAS and STK11 mutations. They can confer resistance to chemotherapy and immunotherapy.",
  POLE: "POLE is a DNA polymerase gene involved in DNA repair. POLE mutations in endometrial and colorectal cancers lead to an 'ultramutated' phenotype (extremely high tumor mutational burden), making these tumors highly responsive to immunotherapy.",
  AKT1: "AKT1 is a central gene in the PI3K/AKT/mTOR signaling pathway. The E17K mutation activates AKT1, driving cancer growth. It is found in some breast, endometrial, and prostate cancers. AKT inhibitors are used in treatment.",
  ESR1: "ESR1 encodes the Estrogen Receptor (ER). Mutations in ESR1 often develop in metastatic ER-positive breast cancer after exposure to aromatase inhibitors, leading to resistance. Novel hormonal therapies (SERDs) are designed to target ESR1-mutated tumors.",
  PIK3R1:
    "PIK3R1 encodes a regulatory subunit of PI3K. Mutations can activate the PI3K pathway similar to PIK3CA mutations, promoting cancer growth in endometrial, breast, and other cancers.",
  BAP1: "BAP1 is a tumor suppressor gene. Inherited mutations cause a cancer syndrome, while somatic mutations are found in mesothelioma, uveal melanoma, and renal cell carcinoma.",
  // Generic Alteration Terms
  FUSION:
    "A Gene Fusion occurs when parts of two different genes join together, often due to a chromosomal rearrangement. This can create a new 'fusion protein' that drives cancer growth. Examples include BCR-ABL, ALK, and NTRK fusions.",
  AMPLIFICATION:
    "Amplification is an increase in the number of copies of a gene. This leads to overproduction of the protein the gene codes for (e.g., HER2 amplification), fueling cancer cell growth.",
  MUTATION:
    "A Mutation is a change in the DNA sequence of a gene. Driver mutations confer a growth advantage to cancer cells. They can be targeted by specific therapies (e.g., EGFR, BRAF inhibitors).",
};

const BIOMARKER_DESCRIPTION_ALIASES: Record<string, string> = {
  FPSA: "FREE PSA",
  "BETA-HCG": "HCG",
  "PIVKA-II": "DCP",
  "BETA-2 MICROGLOBULIN": "B2M",
  "SCC-AG": "SCC",
  // Genetic Aliases
  NTRK1: "NTRK",
  NTRK2: "NTRK",
  NTRK3: "NTRK",
  "HER2/NEU": "HER2",
  "C-KIT": "KIT",
  "C-MET": "MET",
  // IHC Aliases
  "AE1/AE3": "PAN-CYTOKERATIN",
  AE1: "PAN-CYTOKERATIN",
  AE3: "PAN-CYTOKERATIN",
  LCA: "CD45",
  P16INK4A: "P16",
  // Cell Therapy Aliases
  CD276: "B7-H3",
  HHLA2: "B7-H7",
  TNFRSF17: "BCMA",
  FOLH1: "PSMA",
};

const KNOWN_BIOMARKER_NAMES = new Set<string>([
  ...Object.keys(BIOMARKER_REFERENCE_RANGES),
  ...Object.keys(BIOMARKER_DESCRIPTIONS),
  ...Object.keys(BIOMARKER_DESCRIPTION_ALIASES),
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
const MICROBIOLOGY_NON_BIOMARKER_PATTERN =
  /\b(?:culture|microbiology|organism|gram stain|susceptibility|aerobic|anaerobic|fungal|yeast|bacteria|bacterial|mycology|ova and parasite|acid fast|afb)\b/i;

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

  normalised = stripSpecimenQualifiers(normalised);
  // Case is meaningful for these two analytes. Never uppercase the canonical
  // renal label into the gene symbol when re-normalizing a stored result.
  if (
    (/\beGFR\b/u.test(name) &&
      /^(?:EGFR(?:\s*\(.*\))?|(?:CKD[- ]?EPI|MDRD) EGFR)$/u.test(normalised)) ||
    normalised === "ESTIMATED GFR" ||
    normalised === "ESTIMATED GLOMERULAR FILTRATION RATE"
  )
    return "eGFR";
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

export function isRecognizedBiomarkerName(name: string): boolean {
  const normalised = normalizeBiomarkerName(name);
  if (!normalised || isMicrobiologyNonBiomarker(normalised)) {
    return false;
  }
  if (KNOWN_BIOMARKER_NAMES.has(normalised)) {
    return true;
  }
  if (NORMALISED_IHC.has(normalised)) {
    return true;
  }
  return isGeneticMarker(normalised);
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

function isMicrobiologyNonBiomarker(name: string): boolean {
  return MICROBIOLOGY_NON_BIOMARKER_PATTERN.test(name);
}

function stripSpecimenQualifiers(name: string): string {
  // Drop trailing specimen/context descriptors so aliases resolve to canonical names.
  const specimenSuffix =
    /\s*(?:[,;:/-]|\s)*(?:\(|\[)?(SERUM|PLASMA|WHOLE BLOOD|BLOOD|URINE|CSF|PLEURAL FLUID|ASCITIC FLUID|BODY FLUID|EFFUSION|BAL|BRONCHOALVEOLAR LAVAGE|LAVAGE|TISSUE|BIOPSY|FNA|SYNOVIAL FLUID|SYNOVIAL)(?:\)|\])?\s*$/;
  let current = name;
  let next = current.replace(specimenSuffix, "").trim();
  while (next !== current) {
    current = next;
    next = current.replace(specimenSuffix, "").trim();
  }
  return current.replace(/[,:;]+$/, "").trim();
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
