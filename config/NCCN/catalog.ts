import guidelineMarkdown0 from "./Acute Lymphoblastic Leukemia.md";
import guidelineMarkdown1 from "./Acute Myeloid Leukemia.md";
import guidelineMarkdown2 from "./Ampullary Adenocarcinoma.md";
import guidelineMarkdown3 from "./Anal Carcinoma.md";
import guidelineMarkdown4 from "./Appendiceal Neoplasms and Cancers.md";
import guidelineMarkdown5 from "./B-Cell Lymphomas.md";
import guidelineMarkdown6 from "./Basal Cell Skin Cancer.md";
import guidelineMarkdown7 from "./Biliary Tract Cancers.md";
import guidelineMarkdown8 from "./Bladder Cancer.md";
import guidelineMarkdown9 from "./Bone Cancer.md";
import guidelineMarkdown10 from "./Breast Cancer.md";
import guidelineMarkdown11 from "./Castleman Disease.md";
import guidelineMarkdown12 from "./Central Nervous System Cancers.md";
import guidelineMarkdown13 from "./Cervical Cancer.md";
import guidelineMarkdown14 from "./Chronic Lymphocytic Leukemia and Small Lymphocytic Lymphoma.md";
import guidelineMarkdown15 from "./Chronic Myeloid Leukemia.md";
import guidelineMarkdown16 from "./Colon Cancer.md";
import guidelineMarkdown17 from "./Cutaneous Lymphomas.md";
import guidelineMarkdown18 from "./Dermatofibrosarcoma Protuberans.md";
import guidelineMarkdown19 from "./Esophageal and Esophagogastric Junction Cancers.md";
import guidelineMarkdown20 from "./Gastric Cancer.md";
import guidelineMarkdown21 from "./Gastrointestinal Stromal Tumors.md";
import guidelineMarkdown22 from "./Gestational Trophoblastic Neoplasia.md";
import guidelineMarkdown23 from "./Hairy Cell Leukemia.md";
import guidelineMarkdown24 from "./Head and Neck Cancers.md";
import guidelineMarkdown25 from "./Hepatocellular Carcinoma.md";
import guidelineMarkdown26 from "./Histiocytic Neoplasms.md";
import guidelineMarkdown27 from "./Hodgkin Lymphoma.md";
import guidelineMarkdown28 from "./Kaposi Sarcoma.md";
import guidelineMarkdown29 from "./Kidney Cancer.md";
import guidelineMarkdown30 from "./Melanoma: Cutaneous.md";
import guidelineMarkdown31 from "./Melanoma: Uveal.md";
import guidelineMarkdown32 from "./Merkel Cell Carcinoma.md";
import guidelineMarkdown33 from "./Mesothelioma: Peritoneal.md";
import guidelineMarkdown34 from "./Mesothelioma: Pleural.md";
import guidelineMarkdown35 from "./Multiple Myeloma.md";
import guidelineMarkdown36 from "./Myelodysplastic Syndromes.md";
import guidelineMarkdown37 from "./Myeloid and Lymphoid Neoplasms with Eosinophilia and Tyrosine Kinase Gene Fusions.md";
import guidelineMarkdown38 from "./Myeloproliferative Neoplasms.md";
import guidelineMarkdown39 from "./NCCN Guidelines for Hepatobiliary Cancers.md";
import guidelineMarkdown40 from "./Neuroblastoma.md";
import guidelineMarkdown41 from "./Neuroendocrine and Adrenal Tumors.md";
import guidelineMarkdown42 from "./Non-Small Cell Lung Cancer.md";
import guidelineMarkdown43 from "./Occult Primary (Cancer of Unknown Primary [CUP]).md";
import guidelineMarkdown44 from "./Ovarian Cancer Including Fallopian Tube Cancer and Primary Peritoneal Cancer.md";
import guidelineMarkdown45 from "./Pancreatic Adenocarcinoma.md";
import guidelineMarkdown46 from "./Pediatric Acute Lymphoblastic Leukemia.md";
import guidelineMarkdown47 from "./Pediatric Aggressive Mature B-Cell Lymphomas.md";
import guidelineMarkdown48 from "./Pediatric Central Nervous System Cancers.md";
import guidelineMarkdown49 from "./Pediatric Hodgkin Lymphoma.md";
import guidelineMarkdown50 from "./Penile Cancer.md";
import guidelineMarkdown51 from "./Prostate Cancer.md";
import guidelineMarkdown52 from "./Rectal Cancer.md";
import guidelineMarkdown53 from "./Small Bowel Adenocarcinoma.md";
import guidelineMarkdown54 from "./Small Cell Lung Cancer.md";
import guidelineMarkdown55 from "./Soft Tissue Sarcoma.md";
import guidelineMarkdown56 from "./Squamous Cell Skin Cancer.md";
import guidelineMarkdown57 from "./Systemic Light Chain Amyloidosis.md";
import guidelineMarkdown58 from "./T-Cell Lymphomas.md";
import guidelineMarkdown59 from "./Testicular Cancer.md";
import guidelineMarkdown60 from "./Thymomas and Thymic Carcinomas.md";
import guidelineMarkdown61 from "./Thyroid Carcinoma.md";
import guidelineMarkdown62 from "./Uterine Neoplasms.md";
import guidelineMarkdown63 from "./Vaginal Cancer.md";
import guidelineMarkdown64 from "./Vulvar Cancer.md";
import guidelineMarkdown65 from "./Waldenström Macroglobulinemia and Lymphoplasmacytic Lymphoma.md";
import guidelineMarkdown66 from "./Wilms Tumor (Nephroblastoma).md";

export type NccnMarkdownFile = {
  fileName: string;
  content: string;
};

export const NCCN_MARKDOWN_FILES: NccnMarkdownFile[] = [
  { fileName: "Acute Lymphoblastic Leukemia.md", content: guidelineMarkdown0 },
  { fileName: "Acute Myeloid Leukemia.md", content: guidelineMarkdown1 },
  { fileName: "Ampullary Adenocarcinoma.md", content: guidelineMarkdown2 },
  { fileName: "Anal Carcinoma.md", content: guidelineMarkdown3 },
  {
    fileName: "Appendiceal Neoplasms and Cancers.md",
    content: guidelineMarkdown4,
  },
  { fileName: "B-Cell Lymphomas.md", content: guidelineMarkdown5 },
  { fileName: "Basal Cell Skin Cancer.md", content: guidelineMarkdown6 },
  { fileName: "Biliary Tract Cancers.md", content: guidelineMarkdown7 },
  { fileName: "Bladder Cancer.md", content: guidelineMarkdown8 },
  { fileName: "Bone Cancer.md", content: guidelineMarkdown9 },
  { fileName: "Breast Cancer.md", content: guidelineMarkdown10 },
  { fileName: "Castleman Disease.md", content: guidelineMarkdown11 },
  {
    fileName: "Central Nervous System Cancers.md",
    content: guidelineMarkdown12,
  },
  { fileName: "Cervical Cancer.md", content: guidelineMarkdown13 },
  {
    fileName: "Chronic Lymphocytic Leukemia and Small Lymphocytic Lymphoma.md",
    content: guidelineMarkdown14,
  },
  { fileName: "Chronic Myeloid Leukemia.md", content: guidelineMarkdown15 },
  { fileName: "Colon Cancer.md", content: guidelineMarkdown16 },
  { fileName: "Cutaneous Lymphomas.md", content: guidelineMarkdown17 },
  {
    fileName: "Dermatofibrosarcoma Protuberans.md",
    content: guidelineMarkdown18,
  },
  {
    fileName: "Esophageal and Esophagogastric Junction Cancers.md",
    content: guidelineMarkdown19,
  },
  { fileName: "Gastric Cancer.md", content: guidelineMarkdown20 },
  {
    fileName: "Gastrointestinal Stromal Tumors.md",
    content: guidelineMarkdown21,
  },
  {
    fileName: "Gestational Trophoblastic Neoplasia.md",
    content: guidelineMarkdown22,
  },
  { fileName: "Hairy Cell Leukemia.md", content: guidelineMarkdown23 },
  { fileName: "Head and Neck Cancers.md", content: guidelineMarkdown24 },
  { fileName: "Hepatocellular Carcinoma.md", content: guidelineMarkdown25 },
  { fileName: "Histiocytic Neoplasms.md", content: guidelineMarkdown26 },
  { fileName: "Hodgkin Lymphoma.md", content: guidelineMarkdown27 },
  { fileName: "Kaposi Sarcoma.md", content: guidelineMarkdown28 },
  { fileName: "Kidney Cancer.md", content: guidelineMarkdown29 },
  { fileName: "Melanoma: Cutaneous.md", content: guidelineMarkdown30 },
  { fileName: "Melanoma: Uveal.md", content: guidelineMarkdown31 },
  { fileName: "Merkel Cell Carcinoma.md", content: guidelineMarkdown32 },
  { fileName: "Mesothelioma: Peritoneal.md", content: guidelineMarkdown33 },
  { fileName: "Mesothelioma: Pleural.md", content: guidelineMarkdown34 },
  { fileName: "Multiple Myeloma.md", content: guidelineMarkdown35 },
  { fileName: "Myelodysplastic Syndromes.md", content: guidelineMarkdown36 },
  {
    fileName:
      "Myeloid and Lymphoid Neoplasms with Eosinophilia and Tyrosine Kinase Gene Fusions.md",
    content: guidelineMarkdown37,
  },
  { fileName: "Myeloproliferative Neoplasms.md", content: guidelineMarkdown38 },
  {
    fileName: "NCCN Guidelines for Hepatobiliary Cancers.md",
    content: guidelineMarkdown39,
  },
  { fileName: "Neuroblastoma.md", content: guidelineMarkdown40 },
  {
    fileName: "Neuroendocrine and Adrenal Tumors.md",
    content: guidelineMarkdown41,
  },
  { fileName: "Non-Small Cell Lung Cancer.md", content: guidelineMarkdown42 },
  {
    fileName: "Occult Primary (Cancer of Unknown Primary [CUP]).md",
    content: guidelineMarkdown43,
  },
  {
    fileName:
      "Ovarian Cancer Including Fallopian Tube Cancer and Primary Peritoneal Cancer.md",
    content: guidelineMarkdown44,
  },
  { fileName: "Pancreatic Adenocarcinoma.md", content: guidelineMarkdown45 },
  {
    fileName: "Pediatric Acute Lymphoblastic Leukemia.md",
    content: guidelineMarkdown46,
  },
  {
    fileName: "Pediatric Aggressive Mature B-Cell Lymphomas.md",
    content: guidelineMarkdown47,
  },
  {
    fileName: "Pediatric Central Nervous System Cancers.md",
    content: guidelineMarkdown48,
  },
  { fileName: "Pediatric Hodgkin Lymphoma.md", content: guidelineMarkdown49 },
  { fileName: "Penile Cancer.md", content: guidelineMarkdown50 },
  { fileName: "Prostate Cancer.md", content: guidelineMarkdown51 },
  { fileName: "Rectal Cancer.md", content: guidelineMarkdown52 },
  { fileName: "Small Bowel Adenocarcinoma.md", content: guidelineMarkdown53 },
  { fileName: "Small Cell Lung Cancer.md", content: guidelineMarkdown54 },
  { fileName: "Soft Tissue Sarcoma.md", content: guidelineMarkdown55 },
  { fileName: "Squamous Cell Skin Cancer.md", content: guidelineMarkdown56 },
  {
    fileName: "Systemic Light Chain Amyloidosis.md",
    content: guidelineMarkdown57,
  },
  { fileName: "T-Cell Lymphomas.md", content: guidelineMarkdown58 },
  { fileName: "Testicular Cancer.md", content: guidelineMarkdown59 },
  {
    fileName: "Thymomas and Thymic Carcinomas.md",
    content: guidelineMarkdown60,
  },
  { fileName: "Thyroid Carcinoma.md", content: guidelineMarkdown61 },
  { fileName: "Uterine Neoplasms.md", content: guidelineMarkdown62 },
  { fileName: "Vaginal Cancer.md", content: guidelineMarkdown63 },
  { fileName: "Vulvar Cancer.md", content: guidelineMarkdown64 },
  {
    fileName: "Waldenström Macroglobulinemia and Lymphoplasmacytic Lymphoma.md",
    content: guidelineMarkdown65,
  },
  { fileName: "Wilms Tumor (Nephroblastoma).md", content: guidelineMarkdown66 },
];
