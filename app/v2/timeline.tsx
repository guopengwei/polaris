import { useState } from "react";
import { recordDateLabel } from "~/lib/v2/guide-evidence";
import { csv, filterTimeline, type TimelineItem } from "~/lib/v2/timeline";
import { type Space, useInsightAction } from "./insight-actions";
import { useCopy } from "./language";
import { TimelineEntryForm, useEventLabels } from "./timeline-entry-form";
export function Timeline(props: Space & { rows: TimelineItem[] }) {
  const { t, lang } = useCopy();
  const action = useInsightAction(props);
  const labels = useEventLabels();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [months, setMonths] = useState(0);
  const [track, setTrack] = useState(false);
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  const rows = filterTimeline(props.rows, query, type, months, today);
  const unknown = t("Date unknown", "日期未知", "التاريخ غير معروف");
  const origin = (r: TimelineItem) =>
    ({
      record:
        recordDateLabel(r.dateKind, lang) +
        (r.automatic
          ? t(" · Auto-selected", " · 自动选取", " · اختيار تلقائي")
          : ""),
      plan: r.scheduled
        ? t("Care Plan · Scheduled", "照护计划 · 已预约", "خطة الرعاية · مجدول")
        : t("Care Plan", "照护计划", "خطة الرعاية"),
      gemini:
        t("Gemini · check source", "Gemini · 请核对", "Gemini · راجع المصدر") +
        (r.report ? ` · ${recordDateLabel(r.dateKind, lang)} ${r.report}` : ""),
      manual: t("Manual", "手动", "يدوي"),
    })[r.origin];
  const kind = t("Type", "类型", "النوع");
  const download = () => {
    const text = csv([
      [
        t("Date", "日期", "التاريخ"),
        t("Source", "来源", "المصدر"),
        kind,
        t("Title", "标题", "العنوان"),
        t("Description", "描述", "الوصف"),
      ],
      ...rows.map((r) => [
        r.date ?? unknown,
        origin(r),
        labels[r.type],
        r.title || labels[r.type],
        r.description,
      ]),
    ]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "timeline.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <div className="clinical timeline">
      <section className="timeline-controls">
        <TimelineEntryForm action={action} />
        {action.notice}
        <div className="insight-bar">
          <input
            type="search"
            aria-label={t(
              "Search timeline",
              "搜索时间线",
              "بحث في التسلسل الزمني",
            )}
            placeholder={t(
              "Search timeline",
              "搜索时间线",
              "بحث في التسلسل الزمني",
            )}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            aria-label={kind}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">{t("All types", "所有类型", "كل الأنواع")}</option>
            {Object.entries(labels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label={t("Period", "时间段", "الفترة")}
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
          >
            <option value={0}>{t("All time", "全部时间", "كل الوقت")}</option>
            {[3, 6, 12].map((n) => (
              <option key={n} value={n}>
                {n} {t("months", "个月", "شهر")}
              </option>
            ))}
          </select>
        </div>
        <div className="insight-bar">
          <button
            type="button"
            aria-pressed={!track}
            onClick={() => setTrack(false)}
          >
            {t("Months", "按月", "الشهور")}
          </button>
          <button
            type="button"
            aria-pressed={track}
            onClick={() => setTrack(true)}
          >
            {t("Track", "时间轴", "المسار")}
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => window.print()}
          >
            {t("Print", "打印", "طباعة")}
          </button>
          <button type="button" className="quiet" onClick={download}>
            {t("Download CSV", "下载 CSV", "تنزيل CSV")}
          </button>
        </div>
        <small>
          {t(
            "Exported copies stay on this device.",
            "导出的副本将保留在本设备上。",
            "تبقى النسخ المصدّرة على هذا الجهاز.",
          )}
        </small>
      </section>
      <section className={track ? "track" : ""}>
        <h2>
          {t("Events", "事件", "الأحداث")} · {rows.length}{" "}
          <small>
            {t("Excluded", "已排除", "مستبعد")} ·{" "}
            {props.rows.length - rows.length}
          </small>
        </h2>
        {rows.map((r, i) => {
          const previous = rows[i - 1]?.date;
          const gap =
            previous && r.date
              ? (Date.parse(previous) - Date.parse(r.date)) / 86400000
              : 0;
          const heading = !r.date
            ? !i || previous
              ? unknown
              : null
            : !track && previous?.slice(0, 7) !== r.date.slice(0, 7)
              ? r.date.slice(0, 7)
              : null;
          return (
            <div key={r.id}>
              {heading && <h3>{heading}</h3>}
              {track && gap > 0 && (
                <small>
                  {gap} {t("days", "天", "يوم")}
                </small>
              )}
              <article>
                <small>
                  {r.date ?? unknown} · {labels[r.type]} · {origin(r)}
                </small>
                <div>
                  <strong>
                    <bdi>{r.title || labels[r.type]}</bdi>
                  </strong>
                </div>
                {r.description && <p dir="auto">{r.description}</p>}
                {r.link && (
                  <a href={r.link}>
                    {t("View source", "查看来源", "عرض المصدر")}
                  </a>
                )}
                {r.origin === "manual" && (
                  <button
                    type="button"
                    className="quiet"
                    disabled={action.busy}
                    onClick={() =>
                      action.submit(`timeline/${r.id.slice(7)}/remove`)
                    }
                  >
                    {t("Remove", "移除", "إزالة")}
                  </button>
                )}
              </article>
            </div>
          );
        })}
      </section>
    </div>
  );
}
