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
  const docsData = await readFile("scripts/patient_docs.json", "utf8");
  const documents = JSON.parse(docsData);

  const schemaData = await readFile("scripts/schema.json", "utf8");
  const schemas = JSON.parse(schemaData);

  const patientId = "ce47ch11ucuALcTVlauVWQmWbMEliAwN";

  // Build the clinical document contexts for the model
  let docsText = "";
  // The query returns format [{ results: [...] }]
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
Analyze the clinical documents provided below for patient 'gjl' (Patient ID: '${patientId}').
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
6. Convert dates in the filenames/metadata (like '20251231-183536.jpg') to standard format like "2025-12-31 18:35:36" for the time fields if no other dates are provided.
7. Under "检验记录" (Lab Test Record), extract every laboratory/pathology testing item and its values (CD56+ NK cell sub-populations, macrophage density, immunohistochemistry markers like GFAP, Olig-2, p53, ATRX, Ki-67, genomic profile alterations like TERT mutation, EGFR/MET amplifications, Chromosome 7/10 gains/losses, CDKN2A/B deletions, MGMT methylation status, and B7-H3 expression details). Each individual test item should be a row in "检验记录" with "检验报告编号", "就诊号" (null), "患者编号" (must be "${patientId}"), "检验时间", "检验套餐名称", "检验标本", "检验项目中文名称", "检验项目英文名称", "检验定量结果" (the numeric part like 4382.12 or 80 or 50), "检验定性结果" (the qualitative part like "+", "阴性", "未甲基化"), "检验单位" (like "cells/mm²" or "%"), and "参考范围" (null).
8. Under "检查记录" (Examination Record), extract pathology reports which describe morphology and diagnoses. Specifically:
   - The right forehead lesion path report (Glioblastoma, CNS WHO Grade 4)
   - The B7-H3 protein expression pathology report (Glioma)
   For these, fill out:
   - "报告编号": Report sample ID (e.g. S2500023598A) or document ID.
   - "就诊号": null
   - "患者编号": "${patientId}"
   - "检查时间": Date of the report
   - "检查项目名称": Name of the exam (e.g., "病理学检查与免疫组化", "B7-H3蛋白表达检测")
   - "检查类型": "病理"
   - "检查部位": "右额部" or "脑" or "脑胶质瘤"
   - "检查所见": Full description of histology/morphology (e.g. subarachnoid infiltration, diffuse sheets, fibrovascular proliferation, nuclear-to-cytoplasmic ratio, atypia, etc.)
   - "检查结论": Full diagnosis conclusion (e.g. "脑胶质瘤" or "High-grade gliomaconsistent with Glioblastoma CNS WHO Grade 4, NOS")
9. The other 9 tables (门诊病历, 入院记录, 首次病程记录, 病程/查房记录, COT讨论记录, 手术记录, 出院记录, 药品医嘱, 非药品医嘱) have no relevant data in the 5 documents, so they MUST be set to [].

Here are the patient's clinical documents:
${docsText}

Return ONLY the raw JSON object. Do not wrap it in markdown code blocks like \`\`\`json or add any explanation text. The output must be valid JSON parseable directly.`;

  console.log("Calling Gemini API...");
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: "gemini-3.6-flash",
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
    "/home/evidenceserver/Webapp/Polaris_SG/Polaris/json_cases/ce47ch11ucuALcTVlauVWQmWbMEliAwN.json";
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, JSON.stringify(resultObj, null, 2), "utf8");

  console.log(`\nSuccessfully wrote JSON to ${targetPath}`);
}

main().catch((err) => {
  console.error("Extraction error:", err);
  process.exit(1);
});
