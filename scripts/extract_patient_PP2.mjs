import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { GoogleGenAI } from "@google/genai";

async function main() {
  // 1. Get GEMINI_API_KEY from env or .dev.vars
  let apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    try {
      const devVars = await readFile(".dev.vars", "utf8");
      const match = devVars.match(/^GEMINI_API_KEY=(.+)$/m);
      if (match) {
        apiKey = match[1].replace(/['"]/g, "").trim();
      }
    } catch (err) {
      console.warn("Could not read .dev.vars file:", err.message);
    }
  }

  if (!apiKey) {
    console.error("❌ Missing GEMINI_API_KEY.");
    process.exit(1);
  }

  // 2. Read input clinical documents and the table schema definitions
  // We read the documents we just fetched and wrote to patient_docs.json
  const docsData = await readFile("patient_docs.json", "utf8");
  const documents = JSON.parse(docsData);

  const schemaData = await readFile("scripts/schema.json", "utf8");
  const schemas = JSON.parse(schemaData);

  const patientId = "0af3d798-8139-44b9-a740-4f9bcf6072af";

  // Build the clinical document contexts for the model
  let docsText = "";
  const actualDocs = Array.isArray(documents)
    ? documents[0]?.results || documents
    : [];

  console.log(`Loaded ${actualDocs.length} documents for analysis.`);
  actualDocs.forEach((doc, idx) => {
    docsText += `\n--- DOCUMENT ${idx + 1} (ID: ${doc.id}, Title: ${doc.title}) ---\n`;
    docsText += `Title: ${doc.title}\n`;
    docsText += `Summary: ${doc.summary || "No summary"}\n`;
    docsText += `Content:\n${doc.markdown || "No markdown content"}\n`;
  });

  const prompt = `You are an expert clinical data analyst helper.
Analyze the clinical documents provided below for patient 'PP2' / '郭俊莉' (Patient ID: '${patientId}').
Extract all patient case events and map them into the 11 medical tables matching the schemas defined in data_keys.xlsx.

Here is the exact JSON structure of the schemas (with field_cn showing the field name to use as keys):
${JSON.stringify(schemas, null, 2)}

You must return a single JSON object where the keys are the 11 table names:
- "门诊病历"
- "入院记录"
- "首次病程记录"
- "病程/查房记录"
- "COT讨论记录"
- "手术记录"
- "出院记录"
- "检验记录"
- "检查记录"
- "药品医嘱"
- "非药品医嘱"

Rules for extraction:
1. Each table's value MUST be a JSON array of objects.
2. The keys of the objects in each array MUST correspond exactly to the 'field_cn' (Chinese field name) in the schema for that table.
3. If no information is found for a field in a record, set that field value to null.
4. If a table has no records/events found in the documents, set its value to an empty list [].
5. All records must belong to patient ID '${patientId}' (ensure "患者编号" is set to "${patientId}" where required by the schema).
6. Assign standard dates based on the document contents and metadata:
   - For Document 1 (20251231-183536.jpg, Pathology Report of right frontal lesion): use "2025-09-26 00:00:00" as the time (matching the clinical Date Received: 2025-09-26).
   - For Document 2 (Screenshot from 2025-12-31 16-12-38.png, CD56+ NK cell mIHC): use "2025-12-31 16:12:38" as the time (from filename and DB timeline).
   - For Document 3 (20251231-183545.jpg, NGS Genomic Testing): use "2025-12-31 18:35:45" as the time (from filename and DB timeline).
   - For Document 4 (Screenshot from 2025-12-31 16-12-47.png, Macrophage mIHC): use "2025-12-31 16:12:47" as the time (from filename and DB timeline).
   - For Document 5 (S2500023598A-郭俊莉-B7-H3蛋白表达检测.pdf, B7-H3 expression): use "2026-03-03 00:00:00" as the time (from DB timeline).

7. Under "检验记录" (Lab Test Record), extract every laboratory/pathology testing item and its values as separate rows:
   - From Document 1: IDH1 R132H, IDH2 R172K, ATRX, Ki-67, p53, GFAP, Olig-2, H3K27me3, MTAP, Vimentin, c-MET.
   - From Document 2: CD56+, CD56+CD3-, CD3+, CD56+CD3+, GZB+, CD8+, CD56+GZB+, CD3+GZB+, panCK+.
   - From Document 3: MGMT Promoter Methylation, IDH1 R132, IDH2 R172, 1p/19q codeletion, TERT Promoter C228T, TERT Promoter C250T, EGFR, Chromosome 7 (+7), Chromosome 10 (-10), CDKN2A, CDKN2B, BRAF V600E, H3-3A (H3.3 K27M), H3C2 (H3.1 K27M), H3C3 (H3.1 K27M), H3C14 (H3.2 K27M), H3-3A (H3.3 G34), ATRX, TP53, FUBP1, CIC, PTEN, PIK3CA, SMARCB1, SMARCA4, PDGFRA K385, PRKCA D463H, FGFR1, NF1, NF2, CTNNB1, TSC1, TSC2, DICER1, MET, MYCN, KIAA1549::BRAF fusion, ZFTA::RELA fusion, YAP1::MAMLD1 fusion, MN1::BEND2 fusion, NAB2::STAT6 fusion, PTPRZ1::MET fusion.
   - From Document 4: CD68+, CD4+, HLA-DR+, foxp3+, CD4+foxp3+, CD68+HLA-DR+, CD68+HLA-DR-, panCK+.
   - From Document 5: B7-H3 Cytoplasmic (质) and B7-H3 Membranous (膜) expression.
   For each individual test item row, fill:
   - "检验报告编号": "S2500023598A" for Document 5, null for others (or document ID if applicable).
   - "检验编号": null
   - "就诊号": null
   - "患者编号": "${patientId}"
   - "检验时间": Standard date/time matching the report.
   - "检验套餐名称": Name of the test suite (e.g. "脑胶质瘤病理免疫组化" / "多重免疫组化" / "脑肿瘤精准诊断与治疗基因检测" / "B7-H3蛋白表达检测")
   - "检验标本": Specimen type (e.g. "右额叶病变组织" for Doc 1, "脑肿瘤组织/实质" for mIHC/NGS reports, "脑胶质瘤组织" for B7-H3)
   - "检验项目中文名称": Chinese name of the biomarker/test item (e.g., "CD56+经典NK细胞阳性率", "EGFR基因扩增", "B7-H3胞质表达", "Ki-67增殖指数")
   - "检验项目英文名称": English name (e.g., "CD56+CD3-", "EGFR", "B7-H3 Cytoplasmic", "Ki-67")
   - "检验定量结果": The quantitative part, such as percentage or density (e.g., "90.08%", "4329.87 cells/mm²", "20-30%", "50%", etc. Set to null if only qualitative result is available).
   - "检验定性结果": The qualitative part (e.g., "阳性", "阴性", "突变", "无突变", "非甲基化", "扩增", "缺失", "1+", "2+", "3+")
   - "检验单位": The unit of measurement (e.g. "%" or "cells/mm²" or null)
   - "参考范围": null

8. Under "检查记录" (Examination Record), extract pathology reports which describe morphology and diagnoses. Specifically, create 5 separate rows, one for each document:
   - Row 1: Right frontal lobe pathology report (CNS WHO Grade 4 High-grade glioma / Glioblastoma, NOS). "报告编号" = null, "检查项目名称" = "右额叶占位病理活检与免疫组化", "检查类型" = "病理", "检查部位" = "右额叶", "检查所见" = [histology and IHC list from content], "检查结论" = "高级别胶质瘤（CNS WHO 4级），形态学符合胶质母细胞瘤，非特异型(NOS)"
   - Row 2: CD56+ NK cell mIHC. "报告编号" = null, "检查项目名称" = "肿瘤实质多重免疫组化(mIHC)NK细胞检测", "检查类型" = "病理", "检查部位" = "脑/肿瘤实质", "检查所见" = [quantitative cell densities and positive rates], "检查结论" = "肿瘤实质内CD56+ NK细胞浸润显著，缺乏panCK+上皮标记"
   - Row 3: NGS Genomic Testing. "报告编号" = null, "检查项目名称" = "神经系统肿瘤精准诊断与治疗基因检测", "检查类型" = "病理", "检查部位" = "脑/神经系统", "检查所见" = [NGS results including MGMT, TERT, EGFR, MET, CDKN2A/B deletions, chromosomes 7/10 etc], "检查结论" = "IDH野生型，TERT启动子C250T突变，EGFR及MET扩增，CDKN2A/B纯合缺失，染色体7+增/10-失，MGMT启动子非甲基化"
   - Row 4: Macrophage mIHC. "报告编号" = null, "检查项目名称" = "肿瘤实质多重免疫组化(mIHC)免疫细胞浸润检测", "检查类型" = "病理", "检查部位" = "脑/肿瘤实质", "检查所见" = [macrophages CD68+, HLA-DR+, foxp3+ densities and positive rates], "检查结论" = "肿瘤实质内CD68+巨噬细胞和HLA-DR+抗原呈递细胞浸润密集，以M1型为主，Tregs和panCK+极低或无表达"
   - Row 5: B7-H3 protein expression detection. "报告编号" = "S2500023598A", "检查项目名称" = "B7-H3蛋白表达检测", "检查类型" = "病理", "检查部位" = "脑/胶质瘤组织", "检查所见" = [microscopic description and B7-H3 IHC results (cytoplasmic 50% 2+, membranous 20% 2+)], "检查结论" = "脑胶质瘤，中度B7-H3蛋白表达"

9. The other 9 tables (门诊病历, 入院记录, 首次病程记录, 病程/查房记录, COT讨论记录, 手术记录, 出院记录, 药品医嘱, 非药品医嘱) have no relevant data in the 5 documents, so they MUST be set to [].

Here are the patient's clinical documents:
${docsText}

Return ONLY the raw JSON object. Do not wrap it in markdown code blocks like \`\`\`json or add any explanation text. The output must be valid JSON parseable directly.`;

  console.log("Calling Gemini API...");
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash", // Use gemini-2.5-flash which is widely supported and powerful
    contents: [{ text: prompt }],
    config: {
      responseMimeType: "application/json",
      maxOutputTokens: 16000,
    },
  });

  const rawText =
    typeof response.text === "function"
      ? response.text()
      : response.response?.text?.();
  if (!rawText) {
    throw new Error("Empty response from Gemini API.");
  }

  // Clean rawText if it has markdown block formatting (just in case)
  let cleanJson = rawText.trim();
  if (cleanJson.startsWith("```")) {
    cleanJson = cleanJson
      .replace(/^```json\s*/, "")
      .replace(/```$/, "")
      .trim();
  }

  // Parse to validate JSON structure
  let resultObj;
  try {
    resultObj = JSON.parse(cleanJson);
  } catch (e) {
    console.error(
      "Failed to parse Gemini output as JSON. Output was:",
      rawText,
    );
    throw e;
  }

  // Ensure all 11 tables are present
  const requiredTables = [
    "门诊病历",
    "入院记录",
    "首次病程记录",
    "病程/查房记录",
    "COT讨论记录",
    "手术记录",
    "出院记录",
    "检验记录",
    "检查记录",
    "药品医嘱",
    "非药品医嘱",
  ];
  for (const t of requiredTables) {
    if (!resultObj[t]) {
      resultObj[t] = [];
    }
  }

  // Ensure target folder exists and write target file
  const targetPath =
    "/home/evidenceserver/Webapp/Polaris_SG/Polaris/json_cases/0af3d798-8139-44b9-a740-4f9bcf6072af.json";
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, JSON.stringify(resultObj, null, 2), "utf8");

  console.log(`\nSuccessfully wrote JSON to ${targetPath}`);
}

main().catch((err) => {
  console.error("Extraction error:", err);
  process.exit(1);
});
