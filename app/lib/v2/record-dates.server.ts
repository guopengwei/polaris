import {
  COLLECTION_AND_SERVICE_DATE_PRIORITIES,
  dateLabelPattern,
  hasLocalizedAdministrativeDateContext,
  hasLocalizedDemographicDateContext,
  hasLocalizedPriorDateContext,
  hasLocalizedSchedulingDateContext,
  normalizeDateContext,
  REPORT_DATE_LABEL_PRIORITIES,
} from "../documents/international-date-labels";
import { tableDateFieldAt } from "../documents/table-date-context";
import type { sourceDates } from "./evidence";

type Dates = ReturnType<typeof sourceDates>;
const report = dateLabelPattern([
  ...REPORT_DATE_LABEL_PRIORITIES[0].labels,
  "report",
  "reported",
  "date of the report",
  "报告",
  "報告",
]);
const issued = dateLabelPattern([
  ...REPORT_DATE_LABEL_PRIORITIES[1].labels,
  "签发时间",
  "簽發時間",
  "出具日期",
  "issued on",
]);
const exam = dateLabelPattern([
  ...COLLECTION_AND_SERVICE_DATE_PRIORITIES[1].labels,
  "exam time",
  "examination time",
  "examination",
  "date of exam",
  "date of examination",
  "examine date",
  "study date",
  "test date",
  "performed on",
  "检验时间",
  "檢驗時間",
  "检测时间",
  "檢測時間",
  "检查",
  "檢查",
]);
const collected = dateLabelPattern(
  COLLECTION_AND_SERVICE_DATE_PRIORITIES[0].labels,
);
const received = dateLabelPattern([
  "date received",
  "received date",
  "received on",
  "receipt date",
  "收到日期",
  "接收日期",
  "收件日期",
  "收样日期",
  "收樣日期",
  "تاريخ الاستلام",
]);
const unrelated =
  /\b(?:dob|birth|born|prior|previous|comparison|historical|scheduled|appointment|admission|collected|printed)\b|出生|生日|入院|预约|預約|上次|既往|前次|对比|對比|采样|採樣|采集|打印/iu;

function category(label: string) {
  if (
    unrelated.test(label) ||
    hasLocalizedPriorDateContext(label) ||
    hasLocalizedDemographicDateContext(label) ||
    hasLocalizedSchedulingDateContext(label) ||
    collected.test(label)
  )
    return;
  if (received.test(label)) return "received";
  if (hasLocalizedAdministrativeDateContext(label)) return;
  if (report.test(label)) return "report";
  if (issued.test(label)) return "issued";
  if (exam.test(label)) return "exam";
  return "other";
}

// Keep the exact source occurrence, including when a different field has
// the same calendar day. Offsets in evidence use Unicode code points.
export function selectRecordDate(
  text: string,
  dates: Dates,
  ocrReport?: string,
) {
  if (!dates.length) return;
  const chars = Array.from(text);
  let from = 0;
  let offset = 0;
  const candidates = dates.map((token) => {
    const before = chars.slice(from, token.start).join("");
    offset += before.length;
    const field = tableDateFieldAt(text, offset, token.original.length);
    from = token.start + Array.from(token.original).length;
    offset += token.original.length;
    const context = normalizeDateContext(field ?? before.slice(-120));
    const label =
      context
        .split(/[\n;；|。]/u)
        .at(-1)
        ?.trim() ?? "";
    return { token, kind: category(label) };
  });
  for (const kind of ["report", "issued", "exam"] as const) {
    const matches = candidates.filter((c) => c.kind === kind);
    const first = matches[0];
    if (!first) continue;
    if (matches.some((c) => c.token.iso !== first.token.iso)) return;
    return {
      token: first.token,
      kind: kind === "exam" ? ("exam" as const) : ("report" as const),
    };
  }
  const fallback = candidates.filter((c) => c.kind === "other");
  const indexed = fallback.find((c) => c.token.iso === ocrReport);
  if (indexed) return { token: indexed.token, kind: "report" as const };
  // A receipt is a filing date only. Never promote it to an exam or report.
  if (dates.length === 1 && candidates[0]?.kind === "received")
    return { token: candidates[0].token, kind: "received" as const };
  const first = fallback[0];
  if (first && dates.every((t) => t.iso === first.token.iso))
    return { token: first.token, kind: "source" as const };
}
