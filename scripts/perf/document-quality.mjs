// Run with tsx so the benchmark uses the application's extraction code.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import PDFDocument from "@react-pdf/pdfkit";
import {
  extractStructuredInsights,
  STRUCTURED_DOCUMENT_MODEL,
} from "../../app/lib/documents/structured-extraction.ts";
import {
  GOOGLE_MODEL_NAME,
  generateGeminiMarkdown,
} from "../../workers/doc/gemini.ts";
import { verifiedNativePdf } from "../../workers/doc/native-pdf.ts";

const require = createRequire(import.meta.url);
const { createCanvas } = createRequire(
  require.resolve("pdfjs-dist/package.json"),
)("@napi-rs/canvas");
const date = "2026-11-09";
const findings = [
  "Patient: Synthetic Benchmarkperson",
  "Hemoglobin 9.8 g/dL",
  "No evidence of metastasis.",
];
const dated = ["Report date: " + date, ...findings];
const fixtures = [
  { id: "digital", pages: [dated] },
  { id: "repeated-negative", pages: [dated, dated] },
  {
    id: "spanish",
    language: "es",
    pages: [
      [
        "Fecha del informe: " + date,
        findings[0],
        "Hemoglobina 9.8 g/dL",
        "Sin evidencia de metastasis.",
      ],
    ],
  },
  { id: "columns", pages: [dated], columns: true },
  { id: "scan", pages: [dated], raster: [0] },
  { id: "mixed", pages: [dated, dated], raster: [1] },
  { id: "long", pages: Array.from({ length: 18 }, () => dated) },
  { id: "missing-date", pages: [findings], review: true },
  {
    id: "ambiguous-date",
    pages: [["Appointment scheduled: 01/02/2026", ...findings]],
    review: true,
  },
  {
    id: "confirmed-date",
    pages: [findings],
    fallback: { value: date, source: "manual" },
  },
];

// Simple digital pages deliberately use only text operators. The layout gate
// must also see actual pixel-only pages and independent columns.
async function makePdf(fixture) {
  if (fixture.raster) {
    const doc = new PDFDocument({ autoFirstPage: false });
    const parts = [];
    const result = new Promise((resolve, reject) => {
      doc.on("data", (chunk) => parts.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(parts)));
      doc.on("error", reject);
    });
    for (const [i, lines] of fixture.pages.entries()) {
      doc.addPage();
      if (fixture.raster.includes(i)) {
        const canvas = createCanvas(800, 400);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, 800, 400);
        ctx.fillStyle = "black";
        ctx.font = "22px sans-serif";
        for (const [n, line] of lines.entries())
          ctx.fillText(line, 20, 42 + n * 40);
        doc.image(canvas.toBuffer("image/png"), 40, 40, { width: 510 });
      } else doc.text(lines.join("\n"), 40, 40);
    }
    doc.end();
    return await result;
  }
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [" +
      fixture.pages.map((_, i) => 4 + 2 * i + " 0 R").join(" ") +
      "] /Count " +
      fixture.pages.length +
      " >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  for (const [i, lines] of fixture.pages.entries()) {
    const stream = lines
      .map((line, n) => {
        if (fixture.columns && n === 2)
          return "BT /F1 12 Tf 40 640 Td (Hemoglobin) Tj ET BT /F1 12 Tf 325 640 Td (9.8 g/dL) Tj ET";
        return "BT /F1 12 Tf 40 " + (700 - n * 30) + " Td (" + line + ") Tj ET";
      })
      .join("\n");
    objects.push(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 780] /Resources << /Font << /F1 3 0 R >> >> /Contents " +
        (5 + i * 2) +
        " 0 R >>",
      "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
    );
  }
  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (const [i, obj] of objects.entries()) {
    offsets.push(body.length);
    body += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  }
  const start = body.length;
  return Buffer.from(
    body +
      "xref\n0 " +
      offsets.length +
      "\n0000000000 65535 f \n" +
      offsets
        .slice(1)
        .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
        .join("") +
      "trailer\n<< /Size " +
      offsets.length +
      " /Root 1 0 R >>\nstartxref\n" +
      start +
      "\n%%EOF",
  );
}

const policy = process.argv[2] ?? "fixtures";
assert(
  ["fixtures", "baseline", "native", "low-thinking", "faster-facts"].includes(
    policy,
  ),
  "Unknown policy",
);
const key = process.env.GEMINI_API_KEY;
if (policy !== "fixtures")
  assert(
    key,
    "Set GEMINI_API_KEY to an approved synthetic benchmark credential",
  );
const prices = JSON.parse(
  process.env.DOCUMENT_BENCHMARK_USD_PER_MILLION ?? "{}",
);
const fetchProvider = globalThis.fetch;
let calls = [];
if (policy !== "fixtures")
  globalThis.fetch = async (input, init) => {
    let request = new Request(input, init);
    const url = new URL(request.url);
    if (!url.pathname.endsWith(":generateContent"))
      return fetchProvider(request);
    assert.equal(url.origin, "https://generativelanguage.googleapis.com");
    const body = await request.json();
    const transcription = url.pathname.includes(GOOGLE_MODEL_NAME);
    if (policy === "low-thinking" && transcription)
      body.generationConfig.thinkingConfig = { thinkingLevel: "LOW" };
    if (policy === "faster-facts" && !transcription)
      url.pathname = url.pathname.replace(
        STRUCTURED_DOCUMENT_MODEL,
        GOOGLE_MODEL_NAME,
      );
    const model = decodeURIComponent(
      url.pathname.split("/").at(-1).split(":")[0],
    );
    const usage = { model, status: null, costUsd: null };
    calls.push(usage);
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    request = new Request(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: request.signal,
    });
    const res = await fetchProvider(request);
    usage.status = res.status;
    if (res.ok) {
      const tokens = (await res.clone().json()).usageMetadata;
      const rate = prices[model];
      if (
        tokens &&
        rate &&
        Number.isFinite(rate.input) &&
        Number.isFinite(rate.output)
      ) {
        usage.costUsd =
          ((tokens.promptTokenCount ?? 0) * rate.input +
            ((tokens.candidatesTokenCount ?? 0) +
              (tokens.thoughtsTokenCount ?? 0)) *
              rate.output) /
          1e6;
      }
    }
    return res;
  };
const runs = Number(process.argv[3] ?? 1);
assert(Number.isInteger(runs) && runs > 0);
for (const fixture of fixtures) {
  const pdf = await makePdf(fixture);
  const buffer = Uint8Array.from(pdf).buffer;
  const native = await verifiedNativePdf(buffer);
  const expectedNative =
    !fixture.columns && !fixture.raster && fixture.pages.length <= 12;
  assert.equal(Boolean(native), expectedNative, fixture.id);
  if (policy === "fixtures") {
    console.log(
      JSON.stringify({ fixture: fixture.id, native: Boolean(native) }),
    );
    continue;
  }
  const records = [];
  for (let n = 0; n < runs; n++) {
    calls = [];
    const start = Date.now();
    const stages = {
      deadline: start + 720000,
      assertCurrent: async () => {},
      checkpoint: async (_s, _i, _d, compute) => compute(),
    };
    try {
      const direct = policy === "native" && native;
      const transcription = direct
        ? null
        : await generateGeminiMarkdown({
            buffer,
            mimeType: "application/pdf",
            ingestStrategy: "gemini_pdf",
            documentTitle: "Laboratory report",
            language: fixture.language ?? "en",
            google: { apiKey: key },
            providerMode: "google",
            stages,
            logger: { info() {}, warn() {}, error() {} },
          });
      const facts = await extractStructuredInsights({
        apiKey: key,
        documentTitle: "Laboratory report",
        documentText:
          direct || transcription.sourceText || transcription.markdown,
        language: fixture.language ?? "en",
        nativeSource: Boolean(direct),
        fallbackDate: fixture.fallback,
        stages,
      });
      const display = facts.presentation ?? transcription;
      const review = Object.values(facts.dateReview).some((count) => count > 0);
      const labs = [...facts.labResults, ...facts.biomarkers];
      const checks = {
        outcome: review === Boolean(fixture.review),
        clinicalValue: fixture.review
          ? labs.length === 0
          : labs.some(
              (l) =>
                l.value === 9.8 &&
                l.unit.toLowerCase() === "g/dl" &&
                l.observedAt === date,
            ),
        redacted: !JSON.stringify([
          display.markdown,
          display.summary,
          facts,
        ]).includes("Benchmarkperson"),
        negation:
          (
            display.markdown.match(
              /(?:no evidence of metastas|sin evidencia de metastas)/gi,
            ) ?? []
          ).length >= fixture.pages.length,
      };
      records.push({ ms: Date.now() - start, review, checks, calls });
    } catch (e) {
      records.push({ ms: Date.now() - start, error: e.name, calls });
    }
  }
  const times = records.map((r) => r.ms).sort((a, b) => a - b);
  console.log(
    JSON.stringify({
      policy,
      fixture: fixture.id,
      n: runs,
      p50Ms: times[Math.ceil(runs * 0.5) - 1],
      p95Ms: times[Math.ceil(runs * 0.95) - 1],
      records,
    }),
  );
  if (records.some((r) => r.error || Object.values(r.checks).includes(false)))
    process.exitCode = 1;
}
