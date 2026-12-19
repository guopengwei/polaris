import { classifyLabResult } from "../clinical/lab-results";
import { parseLabObservation } from "../documents/lab-observation";
import { fixtureRows, sourceDates } from "./evidence";

export function printedLab(
  name: string,
  token: string,
  unit?: string,
  min?: string,
  max?: string,
) {
  if (
    !name ||
    name.length > 120 ||
    token.length > 240 ||
    (unit && unit.length > 60)
  )
    return;
  const obs = parseLabObservation({
    name,
    value: token,
    unit,
    referenceMin: min,
    referenceMax: max,
  });
  if (
    !obs ||
    (obs.kind === "qualitative" ? !!unit : !unit) ||
    (obs.kind !== "numeric" && (min || max))
  )
    return;
  const normalized = classifyLabResult({
    name,
    resultType: obs.kind === "numeric" ? "numeric" : "qualitative",
    unit,
  }).name;
  if (!normalized) return;
  return {
    name,
    normalized,
    token,
    unit: unit ?? null,
    kind: obs.kind,
    value: obs.kind === "qualitative" ? null : obs.numericValue,
    comparator: obs.kind === "bound" ? obs.operator : null,
    low: obs.kind === "numeric" ? (obs.referenceMin ?? null) : null,
    high: obs.kind === "numeric" ? (obs.referenceMax ?? null) : null,
  };
}
const numeric =
  /^([\p{L}][\p{L}\p{M}\d .()_/%+-]{0,119}?)(?:\s*[:：]\s*|\s+)((?:<=|>=|[=<>≤≥])?\s*[+-]?\d+(?:[.,]\d+)?(?:[Ee][+-]?\d+)?)\s*(%|(?:[x×]?10\^?\d+\/)?[a-zA-Zμµ°][a-zA-Z0-9μµ°/^.²%-]*)(?:\s+(H|L|High|Low|↑|↓|\*))?(?:\s+[([]?([+-]?\d+(?:[.,]\d+)?)\s*[-–]\s*([+-]?\d+(?:[.,]\d+)?)[)\]]?)?(?:\s+(H|L|High|Low|↑|↓|\*))?$/iu;
const quality =
  /^([\p{L}][\p{L}\p{M}\d .()_/%+-]{0,119}?)(?:\s*[:：]\s*|\s+)((?:positive|negative|pending|equivocal|not detected|detected|阳性|阴性|إيجابي|سلبي)(?:\s*\(\d\+\))?)$/iu;

export function parseRecordLabs(quote: string, base: number) {
  const fixtures = new Map(fixtureRows(quote).map((row) => [row.start, row]));
  let offset = 0;
  return quote.split("\n").flatMap((raw) => {
    const fixture = fixtures.get(offset);
    const line = raw.replace(/\r$/, "");
    const start = base + offset;
    offset += Array.from(raw).length + 1;
    const span = { quote: line, start, end: start + Array.from(line).length };
    if (fixture) {
      const lab = printedLab(fixture.name, fixture.value, fixture.unit);
      return lab && sourceDates(fixture.dateText)[0]?.iso === fixture.date
        ? [
            {
              ...lab,
              ...span,
              date: fixture.date,
              uncertain: fixture.uncertain,
              flag: null as string | null,
            },
          ]
        : [];
    }
    if (line.includes("|") || line.length > 520) return [];
    const dates = /\d[./-]\d{1,2}[./-]\d|年|\d{4}/.test(line)
      ? sourceDates(line)
      : [];
    const day = dates.length === 1 ? dates[0] : undefined;
    let text = line.trim();
    if (day && text.startsWith(day.original))
      text = text.slice(day.original.length).trim();
    else if (day && text.endsWith(day.original))
      text = text.slice(0, -day.original.length).trim();
    else if (dates.length) return [];
    const m = numeric.exec(text) ?? quality.exec(text);
    if (!m?.[1] || !m[2] || /^(?:H|L|High|Low)$/i.test(m[3] ?? "")) return [];
    // Reject narrative and grouped digits instead of assigning part of a
    // printed number to the analyte. A test such as CA 19-9 is still valid.
    if (
      (m[4] && m[7]) ||
      /(?:^|\s)\d{1,3}\s+\d{3}(?!\d)/u.test(text) ||
      /^(?:age|weight|height|take|give|use|start|dose|continue|stop|prescribe|biopsy|surgery|visit|appointment|treatment)\b/iu.test(
        m[1],
      ) ||
      /^(?:years?|months?|days?|hours?|weeks?|tablets?|capsules?)$/iu.test(
        m[3] ?? "",
      )
    )
      return [];
    const lab = printedLab(m[1].trim(), m[2].trim(), m[3], m[5], m[6]);
    return lab
      ? [
          {
            ...lab,
            ...span,
            date: day?.iso ?? null,
            uncertain: false,
            flag: m[4] ?? m[7] ?? null,
          },
        ]
      : [];
  });
}
