import { readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { GoogleGenAI } from "@google/genai";

function parseArgs(argv) {
  const args = new Map();
  for (let i = 0; i < argv.length; i += 1) {
    const current = argv[i];
    if (!current.startsWith("--")) continue;
    const key = current.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      args.set(key, next);
      i += 1;
    } else {
      args.set(key, "true");
    }
  }
  return args;
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error(
      "Missing GEMINI_API_KEY. Export it or pass via `GEMINI_API_KEY=... node scripts/gemini/scan-pdf.mjs`.",
    );
    process.exit(1);
  }

  const args = parseArgs(process.argv.slice(2));
  const pdfPath = args.get("file") ?? "hu_full.pdf";
  const prompt =
    args.get("prompt") ??
    "Summarize this medical document and return markdown with key findings, labs, and follow-ups.";

  const resolvedPath = path.isAbsolute(pdfPath)
    ? pdfPath
    : path.join(process.cwd(), pdfPath);

  const pdfBuffer = await readFile(resolvedPath);
  const base64 = pdfBuffer.toString("base64");

  const ai = new GoogleGenAI({ apiKey });
  const contents = [
    { text: prompt },
    {
      inlineData: {
        mimeType: "application/pdf",
        data: base64,
      },
    },
  ];

  console.log(`Uploading ${resolvedPath} to gemini-2.5-flash ...`);
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents,
  });

  const text =
    typeof response.text === "function"
      ? response.text()
      : (response.response?.text?.() ?? JSON.stringify(response, null, 2));
  console.log("\n=== Gemini Response ===\n");
  console.log(text);
}

main().catch((error) => {
  console.error("Gemini PDF scan failed:", error);
  process.exit(1);
});
