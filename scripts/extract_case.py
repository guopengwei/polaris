import json
import os
import requests
import re

def get_api_key():
    # Try environment variable
    api_key = os.environ.get("GEMINI_API_KEY")
    if api_key:
        return api_key
    # Try .dev.vars
    try:
        with open(".dev.vars", "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("GEMINI_API_KEY="):
                    val = line.split("=", 1)[1].strip()
                    # strip quotes if present
                    if val.startswith('"') and val.endswith('"'):
                        val = val[1:-1]
                    elif val.startswith("'") and val.endswith("'"):
                        val = val[1:-1]
                    return val
    except Exception as e:
        print("Could not read .dev.vars:", e)
    return None

def main():
    api_key = get_api_key()
    if not api_key:
        print("❌ GEMINI_API_KEY not found.")
        return

    # Load data
    with open("scripts/patient_docs.json", "r", encoding="utf-8") as f:
        documents = json.load(f)

    with open("scripts/schema.json", "r", encoding="utf-8") as f:
        schemas = json.load(f)

    patient_id = "ce47ch11ucuALcTVlauVWQmWbMEliAwN"

    # Prepare document text
    actual_docs = documents[0].get("results", []) if isinstance(documents, list) else documents
    print(f"Loaded {len(actual_docs)} documents.")

    docs_text = ""
    for idx, doc in enumerate(actual_docs):
        docs_text += f"\n--- DOCUMENT {idx + 1} (ID: {doc.get('id')}, Title: {doc.get('title')}) ---\n"
        docs_text += f"Title: {doc.get('title')}\n"
        docs_text += f"Summary: {doc.get('summary', 'No summary')}\n"
        docs_text += f"Content:\n{doc.get('markdown', 'No content')}\n"

    # Formulate Prompt
    prompt = f"""You are a clinical data extraction specialist.
Analyze the clinical documents provided below for patient 'gjl' (Patient ID: '{patient_id}').
Extract all patient case events and format them into a single JSON object where the keys are the 11 table names and each table's value is an array of objects matching the fields specified in 'data_keys.xlsx'.

The schemas for the 11 tables are:
{json.dumps(schemas, ensure_ascii=False, indent=2)}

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
5. All records must belong to patient ID '{patient_id}' (ensure "患者编号" is set to "{patient_id}").
6. Convert dates in the filenames/metadata (like '20251231-183536.jpg') to standard format like "2025-12-31 18:35:36" for the time fields if no other dates are provided.
7. Under "检验记录" (Lab Test Record), extract every laboratory/pathology testing item and its values (CD56+ NK cell sub-populations, macrophage density, immunohistochemistry markers like GFAP, Olig-2, p53, ATRX, Ki-67, genomic profile alterations like TERT mutation, EGFR/MET amplifications, Chromosome 7/10 gains/losses, CDKN2A/B deletions, MGMT methylation status, and B7-H3 expression details). Each individual test item should be a row in "检验记录" with "检验报告编号", "就诊号" (null), "患者编号" (must be "{patient_id}"), "检验时间", "检验套餐名称", "检验标本", "检验项目中文名称", "检验项目英文名称", "检验定量结果" (the numeric part like 4382.12 or 80 or 50 or 20), "检验定性结果" (the qualitative part like "+", "阴性", "未甲基化"), "检验单位" (like "cells/mm²" or "%"), and "参考范围" (null).
   Note:
   - For Screenshot from 2025-12-31 16-12-38.png: Package name is "肿瘤实质免疫细胞浸润检测(NK细胞)", Sample is "肿瘤实质". Extract CD56+, CD56+CD3-, CD3+, CD56+CD3+, GZB+, CD8+, CD56+GZB+, CD3+GZB+, panCK+.
   - For Screenshot from 2025-12-31 16-12-47.png: Package name is "肿瘤实质免疫细胞浸润检测(巨噬细胞)", Sample is "肿瘤实质". Extract HLA-DR+, CD68+, CD68+HLA-DR+, CD68+HLA-DR-, CD4+, foxp3+, panCK+.
   - For 20251231-183536.jpg: Package name is "免疫组化检测", Specimen is "右额部皮损". Extract GFAP, Olig-2, IDH1 R132H, IDH2 R172K, ATRX, p53, Ki-67, Vimentin, H3K27me3, MTAP, c-MET.
   - For 20251231-183545.jpg: Package name is "基因检测", Specimen is "脑胶质瘤组织". Extract TERT promoter C250T, EGFR amplification, MET amplification, Chromosome 7 gain (+7), Chromosome 10 loss (-10), CDKN2A/CDKN2B homozygous deletion, IDH1/IDH2 mutations, 1p/19q codeletion, BRAF V600E, H3 family mutations, ATRX/TP53/PTEN/PIK3CA/NF1/NF2, fusion genes, MGMT promoter methylation.
   - For S2500023598A-郭俊莉-B7-H3蛋白表达检测.pdf: Package name is "B7-H3蛋白表达检测", Specimen is "脑胶质瘤组织". Extract [NAME] (80%), B7-H3 Cytoplasmic, B7-H3 Membrane.
8. Under "检查记录" (Examination Record), extract pathology reports which describe morphology and diagnoses. Specifically:
   - The right forehead lesion path report (Glioblastoma, CNS WHO Grade 4) from 20251231-183536.jpg.
   - The B7-H3 protein expression pathology report (Glioma) from S2500023598A-郭俊莉-B7-H3蛋白表达检测.pdf.
   For these, fill out:
   - "报告编号": Report sample ID or document ID.
   - "就诊号": null
   - "患者编号": "{patient_id}"
   - "检查时间": Date of the report/screenshot.
   - "检查项目名称": Name of the exam (e.g. "右额部皮损病理组织学检查", "B7-H3蛋白表达病理学检查")
   - "检查类型": "病理"
   - "检查部位": "右额部" or "脑胶质瘤"
   - "检查所见": Full description of histology/morphology (e.g. subarachnoid infiltration, diffuse sheets, fibrovascular proliferation, nuclear-to-cytoplasmic ratio, atypia, etc.)
   - "检查结论": Full diagnosis conclusion (e.g. "脑胶质瘤" or "脑胶质瘤(CNS WHO Grade 4), NOS")
9. The other 9 tables (门诊病历, 入院记录, 首次病程记录, 病程/查房记录, COT讨论记录, 手术记录, 出院记录, 药品医嘱, 非药品医嘱) have no relevant data in the 5 documents, so they MUST be set to [].

Here are the patient's clinical documents:
{docs_text}

Return ONLY the raw JSON object. Do not wrap it in markdown code blocks or add any other text. The output must be valid, parseable JSON.
"""

    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=" + api_key
    headers = {"Content-Type": "application/json"}
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": prompt
                    }
                ]
            }
        ],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.1
        }
    }

    print("Sending POST request to Gemini API...")
    try:
        response = requests.post(url, headers=headers, json=payload)
        response.raise_for_status()
        resp_json = response.json()
        raw_text = resp_json["candidates"][0]["content"]["parts"][0]["text"]
    except Exception as e:
        print("API request failed:", e)
        if 'response' in locals() and response is not None:
            print("Response body:", response.text)
        return

    clean_json = raw_text.strip()
    if clean_json.startswith("```"):
        # Strip markdown wrapper
        clean_json = re.sub(r"^```(json)?\s*", "", clean_json)
        clean_json = re.sub(r"```$", "", clean_json).strip()

    try:
        result_obj = json.loads(clean_json)
    except Exception as e:
        print("Failed to parse JSON output. Raw output was:")
        print(raw_text)
        return

    # Post-validation
    required_tables = [
        "门诊病历", "入院记录", "首次病程记录", "病程/查房记录",
        "COT讨论记录", "手术记录", "出院记录", "检验记录",
        "检查记录", "药品医嘱", "非药品医嘱"
    ]
    for t in required_tables:
        if t not in result_obj:
            result_obj[t] = []

    target_path = "/home/evidenceserver/Webapp/Polaris_SG/Polaris/json_cases/ce47ch11ucuALcTVlauVWQmWbMEliAwN.json"
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    with open(target_path, "w", encoding="utf-8") as f:
        json.dump(result_obj, f, ensure_ascii=False, indent=2)

    print(f"Successfully wrote JSON to {target_path}")

if __name__ == "__main__":
    main()
