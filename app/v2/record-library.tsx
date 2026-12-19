import {
  ChevronDown,
  Download,
  FileText,
  FolderOpen,
  Search,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { recordDateLabel } from "~/lib/v2/guide-evidence";
import { recordDate } from "~/lib/v2/record-library";
import type { readRecords } from "~/lib/v2/records.server";
import { useCopy } from "./language";
import { ExtractionTools, type Findings, LibraryTools } from "./library-tools";
import { RecordPhoto } from "./record-photo";

type Records = Awaited<ReturnType<typeof readRecords>>;
type Row = Records["documents"][number];
function photo(d: Row) {
  return d.mime.startsWith("image/");
}
function matches(d: Row, query: string) {
  const searchable = [
    recordDate(d),
    d.filename,
    d.index?.title,
    d.index?.hospital,
    d.extracted,
    d.mime,
    d.quote,
  ]
    .join(" ")
    .normalize("NFKC")
    .toLowerCase();
  return query
    .trim()
    .normalize("NFKC")
    .toLowerCase()
    .split(/\s+/)
    .every((word) => searchable.includes(word));
}
function byReport(a: Row, b: Row) {
  const first = recordDate(a);
  const second = recordDate(b);
  if (!first || !second)
    return first ? -1 : second ? 1 : b.uploaded - a.uploaded;
  return second.localeCompare(first) || b.uploaded - a.uploaded;
}
export function RecordLibrary({
  caseId,
  findings,
  records,
  endpoint,
  refresh,
  children,
}: {
  caseId?: string;
  findings?: Findings | null;
  records: Records;
  endpoint: string;
  refresh: () => Promise<void>;
  children: (row: Row) => ReactNode;
}) {
  const { t, lang } = useCopy();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("report");
  const [active, setActive] = useState("");
  const [opened, setOpened] = useState<string[]>([]);
  const docs = records.documents;
  const reading = docs.some((d) => d.reading);
  useEffect(() => {
    if (!reading) return;
    const timer = setTimeout(() => void refresh(), 5000);
    return () => clearTimeout(timer);
  }, [reading, refresh]);
  useEffect(() => {
    function jump() {
      if (!/^#(work|decision)-/.test(location.hash)) return;
      const target = document.getElementById(location.hash.slice(1));
      const section = target?.closest("section");
      if (!section?.id.startsWith("work-")) return;
      const id = section.id.slice(5);
      setStatus("");
      setQuery("");
      setOpened((old) => (old.includes(id) ? old : [...old, id]));
      requestAnimationFrame(() => target?.scrollIntoView({ block: "start" }));
    }
    jump();
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, []);
  const title = (d: Row) =>
    d.index?.title ||
    d.filename ||
    d.extracted?.trim().split("\n")[0]?.slice(0, 90) ||
    `${t("Record", "病历", "سجل")} · ${d.id.slice(0, 8)}`;
  const unread = docs.filter(
    (d) => photo(d) && d.status === "original" && !d.reading,
  );
  const choices = unread.map((d) => ({ id: d.id, label: title(d) }));
  const visible = docs.filter(
    (d) =>
      matches(d, query) &&
      (status === "attention"
        ? ["failed", "disputed"].includes(d.status)
        : !status || (d.automatic ? "automatic" : d.status) === status),
  );
  const ids = new Set(visible.map((d) => d.id));
  const list = sort === "report" ? [...docs].sort(byReport) : docs;
  const formatter = new Intl.DateTimeFormat(lang, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const filters = [
    ["", t("All statuses", "全部状态", "كل الحالات")],
    ["automatic", t("Auto-selected", "自动选取", "اختيار تلقائي")],
    ["review", t("Ready", "已就绪", "جاهز")],
    ["accepted", t("Confirmed", "已确认", "مؤكد")],
    ["original", t("Originals", "原件", "الأصول")],
    ["pending", t("Processing", "处理中", "قيد المعالجة")],
    ["attention", t("Needs attention", "需处理", "بحاجة للمتابعة")],
    ["withdrawn", t("Withdrawn", "已撤回", "مسحوب")],
  ] as const;
  return (
    <div className="library">
      <div className="library-controls">
        <h2>
          {t("Record library", "病历库", "مكتبة السجلات")}{" "}
          <small>
            {visible.length === docs.length
              ? docs.length
              : `${visible.length}/${docs.length}`}
          </small>
        </h2>
        {!records.delegated && (
          <LibraryTools
            endpoint={endpoint}
            missing={docs.some((d) => !d.filename)}
            photos={choices}
            refresh={refresh}
            onActive={setActive}
          />
        )}
      </div>
      {caseId && findings && findings.sources.length > 1 && (
        <ExtractionTools
          key={findings.snapshot}
          caseId={caseId}
          data={findings}
          refresh={refresh}
        />
      )}
      {docs.length > 0 && (
        <div className="library-filters">
          <div>
            <Search aria-hidden />
            <input
              type="search"
              aria-label={t("Search records", "搜索病历", "البحث في السجلات")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(
                "Search reports, hospitals or text",
                "搜索报告、医院或正文",
                "ابحث عن التقارير والمستشفيات والنصوص",
              )}
            />
          </div>
          <select
            aria-label={t("Filter by status", "按状态筛选", "تصفية حسب الحالة")}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {filters.map(([key, text]) => (
              <option key={key} value={key}>
                {text}
              </option>
            ))}
          </select>
          <select
            aria-label={t("Sort by", "排序", "ترتيب حسب")}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="report">
              {t("Report date", "报告日期", "تاريخ التقرير")}
            </option>
            <option value="upload">
              {t("Recently uploaded", "最近上传", "الأحدث رفعًا")}
            </option>
          </select>
        </div>
      )}
      {!visible.length && (
        <section className="empty-library">
          <FolderOpen aria-hidden />
          <strong>
            {docs.length
              ? t("No matching records", "没有匹配的病历", "لا توجد نتائج")
              : t("No records yet", "暂无病历", "لا توجد سجلات بعد")}
          </strong>
          {docs.length ? (
            <button
              className="quiet"
              type="button"
              onClick={() => {
                setQuery("");
                setStatus("");
              }}
            >
              {t("Clear filters", "清除筛选", "مسح عوامل التصفية")}
            </button>
          ) : (
            <span>
              {records.delegated
                ? t(
                    "Records assigned to you will appear here.",
                    "分配给您的病历将显示在这里。",
                    "ستظهر هنا السجلات المسندة إليك.",
                  )
                : t(
                    "Uploaded files will appear here.",
                    "上传的文件将显示在这里。",
                    "ستظهر هنا الملفات المرفوعة.",
                  )}
            </span>
          )}
        </section>
      )}
      <div className="library-list">
        {list.map((d) => {
          const found = findings?.sources.find((s) => s.document === d.id);
          const stamp = recordDate(d);
          const confirmed = d.status === "accepted";
          const reportTitle = title(d);
          const path = `${endpoint}/${d.id}`;
          const format = d.mime
            .split("/")[1]
            ?.replace("plain", "txt")
            .toUpperCase();
          const opening = opened.includes(d.id);
          const isReading = d.reading || active === d.id;
          const label = isReading
            ? t("Reading…", "识别中…", "جارٍ القراءة…")
            : d.status === "pending"
              ? t("Processing", "处理中", "قيد المعالجة")
              : d.status === "failed"
                ? t("Processing failed", "处理失败", "فشلت المعالجة")
                : d.automatic
                  ? t("Auto-selected", "自动选取", "اختيار تلقائي")
                  : confirmed
                    ? d.helper
                      ? t("Helper confirmed", "协助者已确认", "أكد المساعد")
                      : t("Patient confirmed", "患者已确认", "أكد المريض")
                    : d.status === "original"
                      ? t("Original only", "仅原件", "الأصل فقط")
                      : d.status === "disputed"
                        ? t(
                            "Disputed · excluded",
                            "有争议 · 已排除",
                            "محل خلاف · مستبعد",
                          )
                        : d.status === "withdrawn"
                          ? t("Withdrawn", "已撤回", "مسحوب")
                          : t("Ready", "已就绪", "جاهز");
          const uploaded = new Date(d.uploaded * 1000);
          const dateLabel = !stamp
            ? t("Uploaded", "上传日期", "تاريخ الرفع")
            : d.date &&
                (d.dateStart === null || d.dateStart !== d.suggestedStart)
              ? t("Confirmed date", "已确认日期", "التاريخ المؤكد")
              : d.suggested
                ? recordDateLabel(d.dateKind, lang)
                : t("From filename", "文件名日期", "من اسم الملف");
          const detailId = `text-${d.id}`;
          const snippet =
            d.automatic && d.index
              ? (d.index.findings[0] ?? d.extracted?.slice(0, 160))
              : confirmed
                ? d.quote
                : d.status === "review"
                  ? d.index?.findings[0]
                  : null;
          return (
            <section
              className="library-item"
              id={`work-${d.id}`}
              key={`${d.id}-${d.revision}`}
              tabIndex={-1}
              hidden={!ids.has(d.id)}
            >
              <div className="record-row">
                {photo(d) && d.status !== "pending" ? (
                  <RecordPhoto path={path} mime={d.mime} />
                ) : (
                  <div className="file-glyph">
                    <FileText aria-hidden />
                    {format}
                  </div>
                )}
                <div className="record-description">
                  <h3
                    id={d.decision ? `decision-${d.decision}` : undefined}
                    tabIndex={-1}
                  >
                    <bdi>{reportTitle}</bdi>
                  </h3>
                  {d.index?.hospital && (
                    <div dir="auto" className="hospital">
                      {d.index.hospital}
                    </div>
                  )}
                  {snippet && (
                    <div className="finding" dir="auto">
                      {snippet}
                    </div>
                  )}
                  <div className="file-info">
                    {d.filename && reportTitle !== d.filename && (
                      <bdi title={d.filename}>{d.filename}</bdi>
                    )}
                    <span>
                      {format}
                      {d.byteSize
                        ? ` · ${Math.ceil(d.byteSize / 1024)} ${t("KB", "KB", "ك.ب")}`
                        : ""}
                    </span>
                  </div>
                </div>
                <div className="library-date">
                  <small>{dateLabel}</small>
                  <time dateTime={stamp || uploaded.toISOString()}>
                    {formatter.format(stamp ? new Date(stamp) : uploaded)}
                  </time>
                </div>
                <div className="record-state">
                  <h4 data-state={d.automatic ? "automatic" : d.status}>
                    {label}
                  </h4>
                </div>
                <div className="row-buttons">
                  {(d.index || !!d.automatic) && (
                    <button
                      className="quiet"
                      type="button"
                      aria-expanded={opening}
                      aria-controls={detailId}
                      onClick={() =>
                        setOpened((old) =>
                          opening
                            ? old.filter((id) => id !== d.id)
                            : [...old, d.id],
                        )
                      }
                    >
                      {opening
                        ? t("Close", "收起", "إغلاق")
                        : t("Details", "详情", "التفاصيل")}
                      <ChevronDown aria-hidden />
                    </button>
                  )}
                  <a
                    href={path}
                    className="download-record"
                    download={d.filename || true}
                    title={t("Download original", "下载原件", "تنزيل الأصل")}
                    aria-label={
                      t("Download original", "下载原件", "تنزيل الأصل") +
                      " · " +
                      d.mime
                    }
                  >
                    <Download aria-hidden />
                  </a>
                </div>
              </div>
              {caseId && findings && found && (
                <ExtractionTools
                  key={findings.snapshot}
                  single
                  caseId={caseId}
                  refresh={refresh}
                  data={{ snapshot: findings.snapshot, sources: [found] }}
                />
              )}
              {d.extracted && (
                <div
                  className="record-detail"
                  id={detailId}
                  hidden={(!!d.index || !!d.automatic) && !opening}
                >
                  {!!d.automatic && (
                    <p className="ocr-source">
                      {t(
                        "The date and excerpt were selected automatically. You can correct them below or exclude this record.",
                        "日期和摘录已自动选取。可在下方更正或排除此记录。",
                        "اختير التاريخ والمقتطف تلقائيًا. يمكنك تصحيحهما أدناه أو استبعاد السجل.",
                      )}
                    </p>
                  )}
                  {d.index && (
                    <p className="ocr-source">
                      {t(
                        "Gemini transcription may contain errors. The original photo is available for comparison.",
                        "Gemini 文字识别可能有误，可查看原图进行比对。",
                        "قد يحتوي نص Gemini على أخطاء. الصورة الأصلية متاحة للمقارنة.",
                      )}
                    </p>
                  )}
                  {children(d)}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
