import { publishPdf } from "~/lib/v2/analysis.server";
import { putCaseObject } from "~/lib/v2/erasure.server";
import {
  guideCitations,
  guideDisclosure,
  recordDateLabel,
} from "~/lib/v2/guide-evidence";
import { hash, verifiedBytes } from "~/lib/v2/records.server";
import fonts from "../../config/pdf-fonts.json";
import {
  PDF_FONT_KEYS,
  type PdfFontBytes,
  requiredPdfFonts,
} from "../pdf/utils/fonts";
import { renderPdfWithPdfKit } from "../pdf/utils/pdfkit-renderer";
import type { CareEnv } from "../web/env";
import { literalExcerpt } from "./excerpt";
export async function renderGuide(env: Pick<CareEnv, "DB" | "R2">, id: string) {
  const row = await env.DB.prepare(
    `SELECT g.case_id,g.citations,g.accepted,g.omitted,g.language,g.run,a.payload_key,a.payload_digest,r.snapshot,r.generation,r.contract
    FROM current_guides g JOIN artifact_pdfs p ON p.artifact=g.id AND p.state='pending'
    JOIN ai_artifacts a ON a.id=g.id JOIN ai_runs r ON r.id=g.run WHERE g.id=? AND a.published+900>unixepoch()`,
  )
    .bind(id)
    .first<{
      case_id: string;
      citations: string;
      accepted: string | null;
      omitted: number | null;
      language: string;
      run: string;
      contract: string;
      payload_key: string | null;
      payload_digest: string | null;
      snapshot: string;
      generation: number;
    }>();
  if (!row) return;
  // Pre-migration local guides retain their original D1-only projection.
  if (row.payload_key !== null || row.payload_digest !== null) {
    if (!row.payload_key || !row.payload_digest)
      throw new Error("Incomplete guide");
    const bytes = await verifiedBytes(env.R2, {
      object_key: row.payload_key,
      digest: row.payload_digest,
    });
    const { contract, run, generation, snapshot, language } = row;
    if (
      new TextDecoder().decode(bytes) !==
      JSON.stringify({
        contract,
        run,
        generation,
        snapshot,
        language,
        citations: JSON.parse(row.citations),
      })
    )
      throw new Error("Guide snapshot mismatch");
  }
  const title =
    row.language === "zh"
      ? "照护指南"
      : row.language === "ar"
        ? "دليل الرعاية"
        : "Care Guide";
  const citations = guideCitations(row.citations, row.accepted);
  const automatic = citations.some((c) => c.automatic);
  const subtitle = automatic
    ? row.language === "zh"
      ? "病历摘录"
      : row.language === "ar"
        ? "مقتطفات السجل"
        : "Record excerpts"
    : row.language === "zh"
      ? "演示 · 已确认的摘录"
      : row.language === "ar"
        ? "تجربة · مقتطفات مؤكدة"
        : "Demo - confirmed excerpts only";
  const evidence = guideDisclosure(row.language, row.omitted, automatic);
  const markdown = [
    evidence.scope,
    evidence.omissions,
    ...citations.map((c) => {
      const authority = c.automatic
        ? row.language === "zh"
          ? "自动选取"
          : row.language === "ar"
            ? "اختيار تلقائي"
            : "Automatic"
        : row.language === "ar"
          ? c.helper
            ? "المساعد"
            : "المريض"
          : row.language === "zh"
            ? c.helper
              ? "协助者"
              : "患者"
            : c.helper
              ? "Helper"
              : "Patient";
      return [
        [
          authority,
          ...(c.dateKind ? [recordDateLabel(c.dateKind, row.language)] : []),
          c.date,
          c.document,
        ].join(" / "),
        c.revision === null ? null : evidence.revision + " " + c.revision,
        c.start === null
          ? null
          : evidence.characters +
            " " +
            (c.start + 1) +
            "–" +
            (c.start + Array.from(c.quote).length),
        evidence.rows(c),
        literalExcerpt(c.quote),
      ]
        .filter(Boolean)
        .join("\n\n");
    }),
  ].join("\n\n");
  const supplied: PdfFontBytes = {};
  for (const script of requiredPdfFonts(title + subtitle + markdown)) {
    const font = fonts.find((f) =>
      PDF_FONT_KEYS[script].endsWith("/" + f.name),
    );
    if (!font) throw new Error("Missing font manifest");
    const object = await env.R2.get(`system/fonts/${font.sha256}/${font.name}`);
    const bytes = await object?.arrayBuffer();
    if (!bytes || (await hash(bytes)) !== font.sha256)
      throw new Error("Font not verified");
    supplied[script] = new Uint8Array(bytes);
  }
  const bytes = await renderPdfWithPdfKit({
    title,
    subtitle,
    markdown,
    metadata: [],
    fonts: supplied,
    direction: row.language === "ar" ? "rtl" : "ltr",
    language: row.language,
  });
  const digest = await hash(bytes.slice().buffer);
  const key = `cases/${row.case_id}/artifacts/${id}/derivatives/${digest}/report.pdf`;
  await putCaseObject(env.DB, env.R2, row.case_id, key, bytes);
  await publishPdf(env.DB, id, { key, digest });
}
