import subprocess
import json
import sys

cmd = [
    "npx", "wrangler", "d1", "execute", "polaris-prod-db",
    "--remote", "--json",
    '--command=SELECT d.id, d.title, i.summary, i.markdown FROM documents d LEFT JOIN document_insights i ON d.id = i.document_id WHERE d.patient_id = "0af3d798-8139-44b9-a740-4f9bcf6072af"'
]

try:
    result = subprocess.run(cmd, capture_output=True, text=True, check=True)
    # Parse wrangler JSON output
    data = json.loads(result.stdout)

    # Save the documents data to a JSON file
    with open("patient_docs.json", "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print("Successfully fetched documents and wrote to patient_docs.json. Total documents found:", len(data[0]["results"]))
except Exception as e:
    print("Error:", e)
    sys.exit(1)
