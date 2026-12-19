import type { EventType } from "./insight-types";
export type TimelineItem = {
  id: string;
  date: string | null;
  origin: "manual" | "record" | "gemini" | "plan";
  type: EventType | "record" | "medication";
  title: string;
  description: string;
  link?: string;
  dateKind?: string;
  scheduled?: boolean;
  report?: string;
  automatic?: boolean;
};
export function filterTimeline(
  items: TimelineItem[],
  query: string,
  type: string,
  months: number,
  today: string,
) {
  const end = new Date(`${today}T00:00:00Z`);
  const day = end.getUTCDate();
  end.setUTCMonth(end.getUTCMonth() - months + 1, 0);
  end.setUTCDate(Math.min(day, end.getUTCDate()));
  const start = end.toISOString().slice(0, 10);
  return items.filter(
    (r) =>
      (!months || (r.date && r.date >= start && r.date <= today)) &&
      (!type || type === r.type) &&
      `${r.title} ${r.description}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
}
export function csv(rows: string[][]) {
  return rows
    .map((row) =>
      row
        .map((value) => {
          const safe = /^[\s\p{Cf}\p{Cc}]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(
            value,
          )
            ? `'${value}`
            : value;
          return `"${safe.replaceAll('"', '""')}"`;
        })
        .join(","),
    )
    .join("\r\n");
}
