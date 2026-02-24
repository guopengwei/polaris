// This file is generated from config/NCCN markdown files.
// Source of truth: markdown files in config/NCCN/.
import Acute_Lymphoblastic_Leukemia_in_Adult from "../../../config/NCCN/Acute Lymphoblastic Leukemia in Adult.md";
import Acute_Lymphoblastic_Leukemia_in_Children from "../../../config/NCCN/Acute Lymphoblastic Leukemia in Children.md";
import Acute_Myeloid_Leukemia from "../../../config/NCCN/Acute Myeloid Leukemia.md";
import Adrenal_Tumors from "../../../config/NCCN/Adrenal Tumors.md";
import Anal_Cancer from "../../../config/NCCN/Anal Cancer.md";
import Basal_Cell_Skin_Cancer from "../../../config/NCCN/Basal Cell Skin Cancer.md";
import Bladder_Cancer from "../../../config/NCCN/Bladder Cancer.md";
import Bone_Cancer from "../../../config/NCCN/Bone Cancer.md";
import Brain_Cancer_Glioma from "../../../config/NCCN/Brain Cancer Glioma.md";
import Breast_Cancer_Ductal_Carcinoma_In_Situ from "../../../config/NCCN/Breast Cancer Ductal Carcinoma In Situ.md";
import Breast_Cancer_Inflammatory_Breast_Cancer from "../../../config/NCCN/Breast Cancer Inflammatory Breast Cancer.md";
import Breast_Cancer_Invasive_Breast_Cancer from "../../../config/NCCN/Breast Cancer Invasive Breast Cancer.md";
import Breast_Cancer_Metastatic_Breast_Cancer from "../../../config/NCCN/Breast Cancer Metastatic Breast Cancer.md";
import Cervical_Cancer from "../../../config/NCCN/Cervical Cancer.md";
import Chronic_Lymphocytic_Leukemia from "../../../config/NCCN/Chronic Lymphocytic Leukemia.md";
import Chronic_Myeloid_Leukemia from "../../../config/NCCN/Chronic Myeloid Leukemia.md";
import Colon_Cancer from "../../../config/NCCN/Colon Cancer.md";
import Cutaneous_B_Cell_Lymphomas from "../../../config/NCCN/Cutaneous B-Cell Lymphomas.md";
import Cutaneous_T_Cell_Lymphomas from "../../../config/NCCN/Cutaneous T-Cell Lymphomas.md";
import Diffuse_Large_B_Cell_Lymphomas from "../../../config/NCCN/Diffuse Large B-Cell Lymphomas.md";
import Esophageal_Cancer from "../../../config/NCCN/Esophageal Cancer.md";
import Follicular_Lymphoma from "../../../config/NCCN/Follicular Lymphoma.md";
import Gallbladder_and_Bile_Duct_Cancers from "../../../config/NCCN/Gallbladder and Bile Duct Cancers.md";
import Gastrointestinal_Stromal_Tumors from "../../../config/NCCN/Gastrointestinal Stromal Tumors.md";
import Hodgkin_Lymphoma_in_Adults from "../../../config/NCCN/Hodgkin Lymphoma in Adults.md";
import Hodgkin_Lymphoma_in_Children from "../../../config/NCCN/Hodgkin Lymphoma in Children.md";
import Kidney_Cancer from "../../../config/NCCN/Kidney Cancer.md";
import Liver_Cancer from "../../../config/NCCN/Liver Cancer.md";
import Mantle_Cell_Lymphoma from "../../../config/NCCN/Mantle Cell Lymphoma.md";
import Marginal_Zone_Lymphomas from "../../../config/NCCN/Marginal Zone Lymphomas.md";
import Melanoma from "../../../config/NCCN/Melanoma.md";
import Mouth_Cancer from "../../../config/NCCN/Mouth Cancer.md";
import Multiple_Myeloma from "../../../config/NCCN/Multiple Myeloma.md";
import Myelodysplastic_Syndromes from "../../../config/NCCN/Myelodysplastic Syndromes.md";
import Myeloproliferative_Neoplasms from "../../../config/NCCN/Myeloproliferative Neoplasms.md";
import Nasopharyngeal_Cancer from "../../../config/NCCN/Nasopharyngeal Cancer.md";
import Neuroendocrine_Tumors from "../../../config/NCCN/Neuroendocrine Tumors.md";
import Non_Small_Cell_Lung_Cancer_Early_and_Locally_Advanced from "../../../config/NCCN/Non-Small Cell Lung Cancer - Early and Locally Advanced.md";
import Non_Small_Cell_Lung_Cancer_Metastatic from "../../../config/NCCN/Non-Small Cell Lung Cancer - Metastatic.md";
import Ovarian_Cancer from "../../../config/NCCN/Ovarian Cancer.md";
import Pancreatic_Cancer from "../../../config/NCCN/Pancreatic Cancer.md";
import Peripheral_T_Cell_Lymphoma from "../../../config/NCCN/Peripheral T-Cell Lymphoma.md";
import Pleural_Mesothelioma from "../../../config/NCCN/Pleural Mesothelioma.md";
import Primary_Central_Nervous_System_Lymphoma from "../../../config/NCCN/Primary Central Nervous System Lymphoma.md";
import Prostate_Cancer_Advanced_Stage from "../../../config/NCCN/Prostate Cancer: Advanced Stage.md";
import Prostate_Cancer_Early_Stage from "../../../config/NCCN/Prostate Cancer: Early Stage.md";
import Rectal_Cancer from "../../../config/NCCN/Rectal Cancer.md";
import Small_Bowel_Adenocarcinoma from "../../../config/NCCN/Small Bowel Adenocarcinoma.md";
import Small_Cell_Lung_Cancer from "../../../config/NCCN/Small Cell Lung Cancer.md";
import Soft_Tissue_Sarcoma from "../../../config/NCCN/Soft Tissue Sarcoma.md";
import Squamous_Cell_Skin_Cancer from "../../../config/NCCN/Squamous Cell Skin Cancer.md";
import Stomach_Cancer from "../../../config/NCCN/Stomach Cancer.md";
import Systemic_Mastocytosis from "../../../config/NCCN/Systemic Mastocytosis.md";
import Throat_Cancer from "../../../config/NCCN/Throat Cancer.md";
import Thyroid_Cancer from "../../../config/NCCN/Thyroid Cancer.md";
import Uterine_Cancer from "../../../config/NCCN/Uterine Cancer.md";
import Waldenstr_m_Macroglobulinemia from "../../../config/NCCN/Waldenström Macroglobulinemia.md";

export type NccnGuidelineSection = {
  heading: string;
  content: string;
};

export type NccnGuidelineReference = {
  id: string;
  title: string;
  heading: string | null;
  version: string | null;
  updatedAt: string | null;
  chapterTitles: string[];
  markdown: string;
  sections: {
    keyPoints?: NccnGuidelineSection;
    questionsToAsk?: NccnGuidelineSection;
    glossary?: NccnGuidelineSection;
  };
};

export type NccnGuidelineView = {
  id: string;
  title: string;
  heading: string | null;
  version: string | null;
  updatedAt: string | null;
  sections: {
    keyPoints?: NccnGuidelineSection;
    questionsToAsk?: NccnGuidelineSection;
    glossary?: NccnGuidelineSection;
  };
};

export type NccnGuidelineSummary = {
  id: string;
  title: string;
  version: string | null;
  updatedAt: string | null;
  metaLabel: string | null;
};

type GuidelineFileEntry = {
  fileName: string;
  content: string;
};

const GUIDELINE_FILES: GuidelineFileEntry[] = [
  {
    fileName: "Acute Lymphoblastic Leukemia in Adult.md",
    content: Acute_Lymphoblastic_Leukemia_in_Adult,
  },
  {
    fileName: "Acute Lymphoblastic Leukemia in Children.md",
    content: Acute_Lymphoblastic_Leukemia_in_Children,
  },
  { fileName: "Acute Myeloid Leukemia.md", content: Acute_Myeloid_Leukemia },
  { fileName: "Adrenal Tumors.md", content: Adrenal_Tumors },
  { fileName: "Anal Cancer.md", content: Anal_Cancer },
  { fileName: "Basal Cell Skin Cancer.md", content: Basal_Cell_Skin_Cancer },
  { fileName: "Bladder Cancer.md", content: Bladder_Cancer },
  { fileName: "Bone Cancer.md", content: Bone_Cancer },
  { fileName: "Brain Cancer Glioma.md", content: Brain_Cancer_Glioma },
  {
    fileName: "Breast Cancer Ductal Carcinoma In Situ.md",
    content: Breast_Cancer_Ductal_Carcinoma_In_Situ,
  },
  {
    fileName: "Breast Cancer Inflammatory Breast Cancer.md",
    content: Breast_Cancer_Inflammatory_Breast_Cancer,
  },
  {
    fileName: "Breast Cancer Invasive Breast Cancer.md",
    content: Breast_Cancer_Invasive_Breast_Cancer,
  },
  {
    fileName: "Breast Cancer Metastatic Breast Cancer.md",
    content: Breast_Cancer_Metastatic_Breast_Cancer,
  },
  { fileName: "Cervical Cancer.md", content: Cervical_Cancer },
  {
    fileName: "Chronic Lymphocytic Leukemia.md",
    content: Chronic_Lymphocytic_Leukemia,
  },
  {
    fileName: "Chronic Myeloid Leukemia.md",
    content: Chronic_Myeloid_Leukemia,
  },
  { fileName: "Colon Cancer.md", content: Colon_Cancer },
  {
    fileName: "Cutaneous B-Cell Lymphomas.md",
    content: Cutaneous_B_Cell_Lymphomas,
  },
  {
    fileName: "Cutaneous T-Cell Lymphomas.md",
    content: Cutaneous_T_Cell_Lymphomas,
  },
  {
    fileName: "Diffuse Large B-Cell Lymphomas.md",
    content: Diffuse_Large_B_Cell_Lymphomas,
  },
  { fileName: "Esophageal Cancer.md", content: Esophageal_Cancer },
  { fileName: "Follicular Lymphoma.md", content: Follicular_Lymphoma },
  {
    fileName: "Gallbladder and Bile Duct Cancers.md",
    content: Gallbladder_and_Bile_Duct_Cancers,
  },
  {
    fileName: "Gastrointestinal Stromal Tumors.md",
    content: Gastrointestinal_Stromal_Tumors,
  },
  {
    fileName: "Hodgkin Lymphoma in Adults.md",
    content: Hodgkin_Lymphoma_in_Adults,
  },
  {
    fileName: "Hodgkin Lymphoma in Children.md",
    content: Hodgkin_Lymphoma_in_Children,
  },
  { fileName: "Kidney Cancer.md", content: Kidney_Cancer },
  { fileName: "Liver Cancer.md", content: Liver_Cancer },
  { fileName: "Mantle Cell Lymphoma.md", content: Mantle_Cell_Lymphoma },
  {
    fileName: "Marginal Zone Lymphomas.md",
    content: Marginal_Zone_Lymphomas,
  },
  { fileName: "Melanoma.md", content: Melanoma },
  { fileName: "Mouth Cancer.md", content: Mouth_Cancer },
  { fileName: "Multiple Myeloma.md", content: Multiple_Myeloma },
  {
    fileName: "Myelodysplastic Syndromes.md",
    content: Myelodysplastic_Syndromes,
  },
  {
    fileName: "Myeloproliferative Neoplasms.md",
    content: Myeloproliferative_Neoplasms,
  },
  { fileName: "Nasopharyngeal Cancer.md", content: Nasopharyngeal_Cancer },
  {
    fileName: "Neuroendocrine Tumors.md",
    content: Neuroendocrine_Tumors,
  },
  {
    fileName: "Non-Small Cell Lung Cancer - Early and Locally Advanced.md",
    content: Non_Small_Cell_Lung_Cancer_Early_and_Locally_Advanced,
  },
  {
    fileName: "Non-Small Cell Lung Cancer - Metastatic.md",
    content: Non_Small_Cell_Lung_Cancer_Metastatic,
  },
  { fileName: "Ovarian Cancer.md", content: Ovarian_Cancer },
  { fileName: "Pancreatic Cancer.md", content: Pancreatic_Cancer },
  {
    fileName: "Peripheral T-Cell Lymphoma.md",
    content: Peripheral_T_Cell_Lymphoma,
  },
  { fileName: "Pleural Mesothelioma.md", content: Pleural_Mesothelioma },
  {
    fileName: "Primary Central Nervous System Lymphoma.md",
    content: Primary_Central_Nervous_System_Lymphoma,
  },
  {
    fileName: "Prostate Cancer: Advanced Stage.md",
    content: Prostate_Cancer_Advanced_Stage,
  },
  {
    fileName: "Prostate Cancer: Early Stage.md",
    content: Prostate_Cancer_Early_Stage,
  },
  { fileName: "Rectal Cancer.md", content: Rectal_Cancer },
  {
    fileName: "Small Bowel Adenocarcinoma.md",
    content: Small_Bowel_Adenocarcinoma,
  },
  { fileName: "Small Cell Lung Cancer.md", content: Small_Cell_Lung_Cancer },
  { fileName: "Soft Tissue Sarcoma.md", content: Soft_Tissue_Sarcoma },
  {
    fileName: "Squamous Cell Skin Cancer.md",
    content: Squamous_Cell_Skin_Cancer,
  },
  { fileName: "Stomach Cancer.md", content: Stomach_Cancer },
  { fileName: "Systemic Mastocytosis.md", content: Systemic_Mastocytosis },
  { fileName: "Throat Cancer.md", content: Throat_Cancer },
  { fileName: "Thyroid Cancer.md", content: Thyroid_Cancer },
  { fileName: "Uterine Cancer.md", content: Uterine_Cancer },
  {
    fileName: "Waldenström Macroglobulinemia.md",
    content: Waldenstr_m_Macroglobulinemia,
  },
];

function parseHeading(markdown: string) {
  const headingLine = markdown
    .split(/\r?\n/)
    .find((line) => line.trim().startsWith("# "));
  if (!headingLine) {
    return { heading: null, title: "", version: null, updatedAt: null };
  }
  const heading = headingLine.replace(/^#\s+/, "").trim();
  const match = heading.match(
    /^(.*?)\s*-\s*Version\s*([^()]+)(?:\(([^)]+)\))?$/i,
  );
  if (match) {
    return {
      heading,
      title: match[1]?.trim() ?? heading,
      version: match[2]?.trim() ?? null,
      updatedAt: match[3]?.trim() ?? null,
    };
  }
  return { heading, title: heading, version: null, updatedAt: null };
}

function parseSections(markdown: string): NccnGuidelineSection[] {
  const lines = markdown.split(/\r?\n/);
  const headings: Array<{ title: string; line: number }> = [];
  lines.forEach((line, index) => {
    const match = line.match(/^(#{2,6})\s+(.+)$/);
    const title = match?.[2]?.trim();
    if (title) {
      headings.push({ title, line: index });
    }
  });

  return headings
    .map((heading, index) => {
      const start = heading.line + 1;
      const end = headings[index + 1]?.line ?? lines.length;
      const content = lines.slice(start, end).join("\n").trim();
      return { heading: heading.title, content };
    })
    .filter((section) => section.content.length > 0);
}

function pickSection(
  sections: NccnGuidelineSection[],
  matcher: RegExp,
  preferredMatcher?: RegExp,
): NccnGuidelineSection | undefined {
  const matches = sections.filter((section) => matcher.test(section.heading));
  if (matches.length === 0) return undefined;
  if (preferredMatcher) {
    const preferred = matches.find((section) =>
      preferredMatcher.test(section.heading),
    );
    if (preferred) return preferred;
  }
  return matches[0];
}

function parseChapterTitles(markdown: string): string[] {
  const lines = markdown.split(/\r?\n/);
  return lines
    .map((line) => {
      const match = line.match(/^###\s+Chapter\s+\d+:\s*(.+)$/i);
      return match?.[1]?.trim() ?? null;
    })
    .filter((value): value is string => Boolean(value));
}

function formatGuidelineMetaLabel(guideline: {
  version: string | null;
  updatedAt: string | null;
}): string | null {
  if (guideline.version && guideline.updatedAt) {
    return `Version ${guideline.version} (${guideline.updatedAt})`;
  }
  if (guideline.version) {
    return `Version ${guideline.version}`;
  }
  if (guideline.updatedAt) {
    return guideline.updatedAt;
  }
  return null;
}

const NCCN_GUIDELINES: Record<string, NccnGuidelineReference> = {};

for (const entry of GUIDELINE_FILES) {
  const baseName = entry.fileName.replace(/\.md$/, "");
  const id = baseName;
  const parsed = parseHeading(entry.content);
  const sections = parseSections(entry.content);
  const keyPoints = pickSection(
    sections,
    /key points/i,
    /all chapters|all chapter|all sections|all topics/i,
  );
  const questionsToAsk = pickSection(
    sections,
    /questions to ask/i,
    /all chapters|all chapter|all sections|all topics/i,
  );
  const glossary = pickSection(sections, /words to know|glossary/i);
  const chapterTitles = parseChapterTitles(entry.content);
  const title =
    parsed.title && parsed.title.trim().split(/\s+/).length >= 2
      ? parsed.title
      : id;

  NCCN_GUIDELINES[id] = {
    id,
    title,
    heading: parsed.heading,
    version: parsed.version,
    updatedAt: parsed.updatedAt,
    chapterTitles,
    markdown: entry.content,
    sections: {
      keyPoints,
      questionsToAsk,
      glossary,
    },
  };
}

export const NCCN_GUIDELINE_IDS = Object.keys(NCCN_GUIDELINES).sort();

export function getNccnGuideline(id: string): NccnGuidelineReference | null {
  return NCCN_GUIDELINES[id] ?? null;
}

export function listNccnGuidelines(): NccnGuidelineSummary[] {
  return Object.values(NCCN_GUIDELINES)
    .map((guideline) => ({
      id: guideline.id,
      title: guideline.title,
      version: guideline.version,
      updatedAt: guideline.updatedAt,
      metaLabel: formatGuidelineMetaLabel(guideline),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function resolveGuidelinePromptContext(
  id: string,
  maxLength: number,
): string | null {
  const guideline = getNccnGuideline(id);
  if (!guideline) return null;
  const blocks: string[] = [];
  blocks.push(`# NCCN Guideline Reference: ${guideline.title}`);
  if (guideline.version || guideline.updatedAt) {
    const meta = formatGuidelineMetaLabel(guideline);
    if (meta) {
      blocks.push(`Version details: ${meta}`);
    }
  }
  if (guideline.chapterTitles.length > 0) {
    blocks.push("Chapters:");
    blocks.push(
      guideline.chapterTitles.map((title) => `- ${title}`).join("\n"),
    );
  }
  if (guideline.sections.keyPoints) {
    blocks.push(`\n## ${guideline.sections.keyPoints.heading}`);
    blocks.push(guideline.sections.keyPoints.content);
  }
  if (guideline.sections.questionsToAsk) {
    blocks.push(`\n## ${guideline.sections.questionsToAsk.heading}`);
    blocks.push(guideline.sections.questionsToAsk.content);
  }
  if (guideline.sections.glossary) {
    blocks.push(`\n## ${guideline.sections.glossary.heading}`);
    blocks.push(guideline.sections.glossary.content);
  }
  blocks.push("\n## Full Guideline Markdown");
  blocks.push(guideline.markdown);

  const combined = blocks.join("\n\n").trim();
  if (combined.length <= maxLength) return combined;
  return combined.slice(0, maxLength);
}
