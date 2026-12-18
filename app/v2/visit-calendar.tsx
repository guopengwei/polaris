import { useState } from "react";
import { localInput } from "~/lib/v2/local-time";
import { visitSchedule } from "~/lib/v2/visit";
import { useCopy } from "./language";

export function VisitCalendar({
  plan,
  now,
}: {
  plan: Parameters<typeof visitSchedule>[0];
  now: number;
}) {
  const { lang, t } = useCopy();
  const [selection, setSelection] = useState("");
  const { visits, visit: next } = visitSchedule(plan, now);
  const focus = next ?? visits.at(-1);
  if (!focus) return null;

  // A visit just after midnight UTC can belong to the preceding month.
  // Group by the saved zone while keeping absolute time order within a month.
  const months = new Map<string, typeof visits>();
  for (const visit of visits) {
    const key = localInput(visit.at, visit.zone).slice(0, 7);
    const group = months.get(key);
    if (group) group.push(visit);
    else months.set(key, [visit]);
  }
  const month = months.has(selection)
    ? selection
    : localInput(focus.at, focus.zone).slice(0, 7);
  return (
    <section aria-labelledby="visit-calendar">
      <h2 id="visit-calendar">
        {t("Visit calendar", "就诊日历", "تقويم الزيارات")}
        <small>{t("Only you", "仅自己", "أنت فقط")}</small>
      </h2>
      <label>
        {t("Month with visits", "有就诊记录的月份", "شهر الزيارات")}
        <select
          value={month}
          onChange={(event) => setSelection(event.target.value)}
        >
          {[...months.keys()].sort().map((key) => (
            <option key={key} value={key}>
              {new Date(key + "-01T00:00:00Z").toLocaleDateString(lang, {
                timeZone: "UTC",
                year: "numeric",
                month: "short",
              })}
            </option>
          ))}
        </select>
      </label>
      <ul className="visits">
        {months.get(month)?.map((visit) => (
          <li key={visit.id}>
            <a href={`#entry-${visit.id}`}>
              <span>
                <strong>
                  {visit.id === next?.id
                    ? t("Next visit", "下次就诊", "الزيارة القادمة")
                    : visit.instant <= now
                      ? t("Past", "已过", "سابقة")
                      : t("Upcoming", "即将到来", "قادمة")}
                </strong>
                {" · "}
                <bdi>{visit.text}</bdi>
              </span>
              <time dateTime={visit.at}>
                {new Date(visit.instant).toLocaleString(lang, {
                  timeZone: visit.zone,
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                  timeZoneName: "shortOffset",
                })}{" "}
                <bdi dir="ltr">{visit.zone.replaceAll("_", " ")}</bdi>
              </time>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
