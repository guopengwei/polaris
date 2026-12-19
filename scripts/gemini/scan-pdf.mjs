import { readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { DEFAULT_GEMINI_MODEL } from "../../app/lib/gemini/model.ts";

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
    console.error("❌ Missing GEMINI_API_KEY environment variable.");
    console.error(
      "\nUsage: GEMINI_API_KEY=your-key node scripts/gemini/scan-pdf.mjs [options]",
    );
    console.error("\nOptions:");
    console.error("  --file <path>    Path to PDF file (default: hu_full.pdf)");
    console.error("  --prompt <text>  Custom prompt for analysis");
    console.error(
      `  --model <name>   Gemini model to use (default: ${DEFAULT_GEMINI_MODEL})`,
    );
    process.exit(1);
  }

  const args = parseArgs(process.argv.slice(2));
  const pdfPath = args.get("file") ?? "hu_full.pdf";
  const prompt =
    args.get("prompt") ??
    "Summarize this medical document and return markdown with key findings, labs, and follow-ups.";
  const model = args.get("model") ?? DEFAULT_GEMINI_MODEL;

  const resolvedPath = path.isAbsolute(pdfPath)
    ? pdfPath
    : path.join(process.cwd(), pdfPath);

  console.log(`📄 Reading PDF: ${resolvedPath}`);

  let pdfBuffer;
  try {
    pdfBuffer = await readFile(resolvedPath);
  } catch (error) {
    console.error(`❌ Failed to read PDF file: ${error.message}`);
    console.error(`   Path: ${resolvedPath}`);
    process.exit(1);
  }

  const base64 = pdfBuffer.toString("base64");
  const sizeKB = (pdfBuffer.length / 1024).toFixed(2);

  console.log(`📦 File size: ${sizeKB} KB`);
  console.log(`🤖 Using model: ${model}`);
  console.log(
    `📝 Prompt: ${prompt.substring(0, 100)}${prompt.length > 100 ? "..." : ""}`,
  );
  console.log("\n⏳ Uploading to Gemini...\n");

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

  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      maxOutputTokens: 16000,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.HIGH,
      },
    },
  });

  const text =
    typeof response.text === "function"
      ? response.text()
      : (response.response?.text?.() ?? JSON.stringify(response, null, 2));

  console.log("=".repeat(60));
  console.log("✨ Gemini Response");
  console.log("=".repeat(60));
  console.log(`\n${text}\n`);
  console.log("=".repeat(60));
}

main().catch((error) => {
  console.error("Gemini PDF scan failed:", error);
  process.exit(1);
});
