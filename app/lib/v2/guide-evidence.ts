import type { EvidenceManifest } from "./evidence";

type Citation = {
  helper?: number;
  document: string;
  decision: string;
  date: string;
  quote: string;
};

// D1 validates the full evidence against the source. Only project the
// fields needed to trace a quote. Never send the manifest to the browser.
export function guideCitations(
  citations: string | null,
  accepted: string | null,
) {
  const entries = JSON.parse(accepted ?? "[]") as EvidenceManifest["accepted"];
  const byId = new Map(entries.map((e) => [e.decision, e]));
  return (JSON.parse(citations ?? "[]") as Citation[]).map((c) => {
    const source = byId.get(c.decision);
    const rows = source?.details?.rows ?? [];
    const uncertain = rows.filter((r) => r.uncertain).length;
    return {
      ...c,
      automatic: source?.authority === "automatic",
      dateKind: source?.details?.dateKind,
      revision: source?.revision ?? null,
      start: source?.details?.start ?? null,
      reported: rows.length - uncertain,
      uncertain,
    };
  });
}

export function guideDisclosure(
  language: string,
  omitted: number | null,
  automatic = false,
) {
  const t = (en: string, zh: string, ar: string) =>
    language === "zh" ? zh : language === "ar" ? ar : en;
  return {
    scope: automatic
      ? t(
          "Includes automatically selected excerpts. Transcriptions can contain errors. The guide does not verify medical facts.",
          "含自动选取的摘录。文字识别可能有误，指南不核实医疗事实。",
          "يتضمن مقتطفات مختارة تلقائيًا. قد يحتوي النص على أخطاء ولا يتحقق الدليل من المعلومات الطبية.",
        )
      : t(
          "Only the excerpts were confirmed. This guide does not verify medical facts or include the rest of each report, personal notes or later records.",
          "仅核对了摘录。指南未核实医疗事实，也不包括报告的其余部分、个人笔记或后续病历。",
          "اقتصر التأكيد على المقتطفات. لا يتحقق الدليل من المعلومات الطبية ولا يشمل بقية التقارير أو الملاحظات الشخصية أو السجلات اللاحقة.",
        ),
    omissions:
      omitted === null
        ? t(
            "Earlier record set. The number of excluded records is unknown.",
            "早期记录，未收录的病历数量未知。",
            "مجموعة سجلات سابقة. عدد السجلات المستبعدة غير معروف.",
          )
        : t(
            "Records excluded at the time of review",
            "核对时未收录的病历数",
            "عدد السجلات المستبعدة عند المراجعة",
          ) +
          " · " +
          omitted,
    revision: t("Source revision", "来源版本", "إصدار المصدر"),
    characters: t(
      "Characters in extracted text",
      "提取文本中的字符位置",
      "موضع الأحرف في النص المستخرج",
    ),
    rows: (c: { reported: number; uncertain: number }) =>
      c.reported + c.uncertain
        ? t("Extracted rows", "提取的数据行", "الصفوف المستخرجة") +
          " · " +
          t("Reported", "已报告", "مذكور") +
          " " +
          c.reported +
          " · " +
          t("Uncertain", "不确定", "غير مؤكد") +
          " " +
          c.uncertain
        : null,
  };
}

export function recordDateLabel(kind: string | undefined, language: string) {
  const labels =
    kind === "received"
      ? ["Received date", "接收日期", "تاريخ الاستلام"]
      : kind === "exam"
        ? ["Exam date", "检查日期", "تاريخ الفحص"]
        : kind === "source"
          ? ["In report", "原文日期", "في التقرير"]
          : ["Report date", "报告日期", "تاريخ التقرير"];
  return labels[language === "zh" ? 1 : language === "ar" ? 2 : 0];
}
