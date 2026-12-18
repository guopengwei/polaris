import type { assignedSources } from "./attestation.server";
import type { readRecords } from "./records.server";

type Records = Awaited<ReturnType<typeof readRecords>>;
export type RowSource = Pick<
  Awaited<ReturnType<typeof assignedSources>>[number],
  "id" | "date" | "rows" | "quoteStart"
>;

// The upload preview includes unreviewed rows outside the selected excerpt.
// Only use the intersection of the snapshot and the current document decisions.
export function patientRowSources(records: Records): RowSource[] {
  if (records.delegated) return [];
  const documents = new Map(records.documents.map((d) => [d.id, d]));
  return (records.snapshot?.manifest?.accepted ?? []).flatMap((source) => {
    const current = documents.get(source.document);
    return current?.status === "accepted" &&
      current.revision === source.revision &&
      current.decision === source.decision &&
      source.details?.rows.length
      ? [
          {
            id: source.decision,
            date: source.date,
            quoteStart: source.details.start,
            rows: source.details.rows,
          },
        ]
      : [];
  });
}

export function groupRecordRows(sources: RowSource[]) {
  type Point = {
    row: RowSource["rows"][number];
    source: string;
    reportDate: string;
    offset: number;
  };
  const groups = new Map<
    string,
    { name: string; unit: string; points: Point[] }
  >();
  for (const { id, date, rows, quoteStart } of sources) {
    if (quoteStart === null) continue;
    for (const row of rows) {
      const { name, unit } = row;
      const key = JSON.stringify([name, unit]);
      let group = groups.get(key);
      if (!group) {
        group = { name, unit, points: [] };
        groups.set(key, group);
      }
      group.points.push({
        row,
        source: id,
        reportDate: date,
        offset: quoteStart,
      });
    }
  }
  for (const { points } of groups.values())
    points.sort((a, b) =>
      a.row.date < b.row.date ? -1 : a.row.date > b.row.date ? 1 : 0,
    );
  return Array.from(groups, ([key, group]) => ({ key, ...group }));
}
