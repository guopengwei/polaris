import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { GoogleGenAI } from "@google/genai";

async function main() {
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

  const docsData = await readFile(
    "scripts/patient_docs_liusixuan.json",
    "utf8",
  );
  const actualDocs = JSON.parse(docsData);

  const schemaData = await readFile("scripts/schema.json", "utf8");
  const schemas = JSON.parse(schemaData);

  const patientId = "fRHfWqI3H5s5NmZYOIxjYBMYKoBm8cqh";

  let docsText = "";
  actualDocs.forEach((doc, idx) => {
    docsText += `\n--- DOCUMENT ${idx + 1} (ID: ${doc.id}, Title: ${doc.title}) ---\n`;
    docsText += `Title: ${doc.title}\n`;
    docsText += `Summary: ${doc.summary || "No summary"}\n`;
    docsText += `Content:\n${doc.markdown || "No markdown content"}\n`;
  });

  const prompt = `You are an expert clinical data analyst helper.
Analyze the clinical documents provided below for patient '刘思璇' (Patient ID: '${patientId}').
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
6. Convert dates in the filenames/metadata/content to standard format like "YYYY-MM-DD HH:mm:ss" for the time fields. For dates without times, default the time to "00:00:00". For example:
   - "2022年4月22日报告" -> "2022-04-22 00:00:00"
   - "2022年11月22日报告" -> "2022-11-22 00:00:00"
   - "2025-06-25" -> "2025-06-25 00:00:00"
7. Under "检验记录" (Lab Test Record), extract every laboratory/pathology testing item and its values (like ER, PgR, HER2, CK7, GATA3, GCDFP15, Mammaglobin, CK20, TTF1 and scan glucose level). Each individual test item should be a row in "检验记录" with "检验报告编号" (use document ID or report ID), "检验编号" (null), "就诊号" (null), "患者编号" (must be "${patientId}"), "检验时间" (e.g. "2022-04-22 00:00:00" or "2022-11-22 00:00:00" or "2025-06-25 00:00:00"), "检验套餐名称" (e.g., "免疫组化检测" or "受体检测" or "血糖检测"), "检验标本" (e.g. "右乳肿块穿刺组织" or "右乳皮肤浸润性丘疹" or "血液"), "检验项目中文名称" (e.g. "雌激素受体" or "孕激素受体" or "人表皮生长因子受体2" or "血糖"), "检验项目英文名称" (e.g. "ER" or "PgR" or "PR" or "HER2" or "CERBB2" or "CK7" or "GATA3" or "GCDFP15" or "Mammaglobin" or "CK20" or "TTF1" or "Glucose"), "检验定量结果" (the numeric part like 0 or 3 or 4.9 or null), "检验定性结果" (the qualitative part like "阴性" or "阳性" or "Negative" or "Positive"), "检验单位" (like "%" or "mmol/l" or null), and "参考范围" (null).
8. Under "检查记录" (Examination Record), extract pathology reports and PET/CT scan reports which describe morphology and diagnoses. Specifically:
   - The right breast core biopsy pathology report (2022-04-22)
   - The right breast skin biopsy pathology report (2022-11-22)
   - The PET/CT examination report (2025-06-25)
   For these, fill out:
   - "报告编号": Report document ID or null
   - "就诊号": null
   - "患者编号": "${patientId}"
   - "检查时间": Date of the report/scan (e.g. "2022-04-22 00:00:00", "2022-11-22 00:00:00", "2025-06-25 00:00:00")
   - "检查项目名称": Name of the exam (e.g., "右乳核心活检病理检查" or "右乳皮肤活检病理检查" or "PET/CT检查")
   - "检查类型": "病理" or "PET/CT" or similar
   - "检查部位": "右乳" or "右乳皮肤" or "全身" or similar
   - "检查所见": Full description of histology/morphology or findings
   - "检查结论": Full diagnosis/examination conclusion
9. The other 9 tables (门诊病历, 入院记录, 首次病程记录, 病程/查房记录, COT讨论记录, 手术记录, 出院记录, 药品医嘱, 非药品医嘱) have no relevant data in these documents, so they MUST be set to [].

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

  let cleanJson = rawText.trim();
  if (cleanJson.startsWith("```")) {
    cleanJson = cleanJson
      .replace(/^```json\s*/, "")
      .replace(/```$/, "")
      .trim();
  }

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

  const targetPath =
    "/home/evidenceserver/Webapp/Polaris_SG/Polaris/json_cases/fRHfWqI3H5s5NmZYOIxjYBMYKoBm8cqh.json";
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, JSON.stringify(resultObj, null, 2), "utf8");

  console.log(`\nSuccessfully wrote JSON to ${targetPath}`);
}

main().catch((err) => {
  console.error("Extraction error:", err);
  process.exit(1);
});
