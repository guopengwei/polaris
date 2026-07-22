import openpyxl
import json

wb = openpyxl.load_workbook('data_keys.xlsx')
sheet = wb.active

tables = {}
for i, row in enumerate(sheet.iter_rows(values_only=True)):
    if i == 0:
        continue
    table_name = row[0]
    if not table_name:
        continue
    field_cn = row[1]
    field_en = row[2]
    field_desc = row[3]

    if table_name not in tables:
        tables[table_name] = []

    tables[table_name].append({
        "field_cn": field_cn,
        "field_en": field_en,
        "field_desc": field_desc
    })

with open("scripts/schema.json", "w", encoding="utf-8") as f:
    json.dump(tables, f, ensure_ascii=False, indent=2)

print("Saved schemas to scripts/schema.json")
