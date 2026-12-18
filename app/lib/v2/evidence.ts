import { BUDDHIST_MARKER } from "../clinical/date-calendars";
import { normalizeDateText } from "../clinical/date-text";
import {
  findInternationalDateCandidates,
  parseInternationalDate,
} from "../clinical/international-date-parser";

// Classify only dates the existing calendar-aware parser has accepted.
const buddhist = new RegExp(`^${BUDDHIST_MARKER}|${BUDDHIST_MARKER}$`, "iu");
export function sourceCalendar(raw: string) {
  const token = normalizeDateText(raw);
  if (/^(令和|平成|昭和|大正|明治)/u.test(token)) return "japanese";
  if (/^(民國|民国|ROC|Minguo)/iu.test(token)) return "roc";
  if (buddhist.test(token)) return "buddhist";
  return "gregory";
}
export function sourceDates(text: string) {
  const options = [];
  let offset = 0;
  let previous = 0;
  for (const token of findInternationalDateCandidates(text)) {
    if (token.ambiguousNumeric || token.length > 100) continue;
    const original = text.slice(token.index, token.index + token.length);
    if (parseInternationalDate(original) !== token.value) continue;
    offset += Array.from(text.slice(previous, token.index)).length;
    previous = token.index;
    const start = offset;
    options.push({
      original,
      iso: token.value,
      calendar: sourceCalendar(original),
      start,
    });
  }
  return options;
}

// A closed, synthetic pipe-delimited format. No interpretation of free text,
// unit conversion, interpolation or report-date fallback. Spans use Unicode
// code points so that they agree with SQLite instr and length.
export function fixtureRows(quote: string) {
  const rows = [];
  let offset = 0;
  for (const line of quote.split("\n")) {
    const [dateText, name, value, unit, quality, ...extra] = line
      .split("|")
      .map((s) => s.trim());
    const end = offset + Array.from(line).length;
    if (
      !extra.length &&
      dateText &&
      name &&
      value &&
      unit &&
      (quality === "uncertain" || quality === "reported") &&
      /^[+-]?\d+(?:\.\d+)?$/.test(value)
    ) {
      const date = parseInternationalDate(dateText);
      if (date)
        rows.push({
          name,
          value,
          unit,
          date,
          dateText,
          uncertain: quality === "uncertain",
          start: offset,
          end,
        });
    }
    offset = end + 1;
  }
  return rows;
}
export type EvidenceManifest = {
  conditionDecision?: string | null;
  condition:
    | "unknown"
    | {
        id: string;
        prior: string | null;
        authority: "patient";
        actor: string;
        recorded: number;
        provenance: "record" | "personal";
        label: string;
        source: string | null;
        document: string | null;
        sourceRevision: number | null;
      };
  accepted: {
    document: string;
    decision: string;
    revision: number;
    digest: string;
    authority: "patient" | "helper" | "automatic";
    date: string;
    details: {
      dateKind?: "report" | "exam" | "source" | "received";
      locator?: "selected" | "unique";
      originalDate: string;
      calendar?: ReturnType<typeof sourceCalendar>;
      dateStart?: number | null;
      dateEnd?: number | null;
      start: number;
      end: number;
      rows: Array<
        ReturnType<typeof fixtureRows>[number] & {
          calendar?: ReturnType<typeof sourceCalendar>;
        }
      >;
    } | null;
  }[];
  omissions: { document: string; revision: number; status: string }[];
};
