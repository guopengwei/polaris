import { FileImage, FileText, FolderOpen, Link2 } from "lucide-react";
import { useState } from "react";
import { useHydrated } from "~/hooks/use-hydrated";
import type { readRecords } from "~/lib/v2/records.server";
import { Condition } from "./condition";
import { useCopy } from "./language";
import { ShareSource } from "./patient-brief";
import type { Save } from "./plan";
import { RecordPhoto } from "./record-photo";
import { RecordUpload } from "./record-upload";
import { ReviewExcerpt } from "./review-excerpt";
import { ReviewHistory } from "./review-history";
import { useViewPost } from "./session-view";
import type { TreatmentRow } from "./treatment-history";

type RecordsData = Awaited<ReturnType<typeof readRecords>>;
export function Records({
  saving,
  records,
  history,
  physicians,
  managers,
  caseId,
  save,
  refresh,
}: {
  saving: boolean;
  records: RecordsData;
  managers: { id: string; name: string }[];
  history: TreatmentRow[];
  physicians: { id: string; name: string; credential: string }[];
  caseId: string;
  save: Save;
  refresh: () => Promise<void>;
}) {
  const { t, lang } = useCopy();
  const viewPost = useViewPost();
  const [link, setLink] = useState<{ id: string; href: string }>();
  const [working, setWorking] = useState(false);
  const ready = useHydrated();
  const busy = !ready || saving || working;
  const [error, setError] = useState(false);
  const endpoint = `/api/cases/${caseId}/documents`;
  return (
    <div className="records-layout" aria-busy={saving || working}>
      <RecordUpload
        key={caseId}
        endpoint={endpoint}
        refresh={refresh}
        documents={records.documents}
        delegated={records.delegated}
        patient={records.patient}
      />
      <div className="record-tools">
        {!records.delegated && (
          <Condition busy={busy} records={records} save={save} />
        )}
        {!records.delegated && (
          <section>
            <h2>
              <Link2 aria-hidden />
              {t("Upload-only link", "仅限上传的链接", "رابط للرفع فقط")}
            </h2>
            <p>
              {t(
                "Anyone with this link can send one file within 15 minutes. They can’t see your records.",
                "持有链接的人可在15分钟内上传一份文件，不能查看病历。",
                "يمكن لحامل الرابط رفع ملف واحد خلال 15 دقيقة دون صلاحية العرض.",
              )}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setWorking(true);
                setError(false);
                try {
                  const response = await viewPost(
                    `/api/cases/${caseId}/links`,
                    {},
                  );
                  if (!response.ok) throw new Error();
                  const result = (await response.json()) as {
                    id: string;
                    token: string;
                  };
                  setLink({
                    id: result.id,
                    href: `${location.origin}/upload/${result.id}#${result.token}`,
                  });
                  await refresh();
                } catch {
                  setError(true);
                } finally {
                  setWorking(false);
                }
              }}
            >
              {t("Create link", "创建链接", "إنشاء رابط")}
            </button>
            {error && (
              <p role="alert">
                {t(
                  "Couldn’t create a link. Try again.",
                  "无法创建链接，请重试。",
                  "تعذر إنشاء الرابط. حاول مجددًا.",
                )}
              </p>
            )}
            {records.links.map((row) => (
              <article key={row.id}>
                {link?.id === row.id && (
                  <label>
                    {t("Copy link", "复制链接", "نسخ الرابط")}
                    <input
                      readOnly
                      onFocus={(e) => e.currentTarget.select()}
                      value={link.href}
                    />
                  </label>
                )}
                <p>{new Date(row.expires * 1000).toISOString()}</p>
                <button
                  type="button"
                  className="quiet"
                  disabled={busy}
                  onClick={() =>
                    save(
                      { kind: "cancelLink", link: row.id },
                      t("Link disabled", "链接已停用", "تم تعطيل الرابط"),
                    )
                  }
                >
                  {t("Disable link", "停用链接", "تعطيل الرابط")}
                </button>
              </article>
            ))}
          </section>
        )}
      </div>
      <div className="library">
        <h2>
          {t("Record library", "病历库", "مكتبة السجلات")}{" "}
          <small>{records.documents.length}</small>
        </h2>
        {!records.documents.length && (
          <section className="empty-library">
            <FolderOpen aria-hidden />
            <strong>
              {t("No records yet", "暂无病历", "لا توجد سجلات بعد")}
            </strong>
            <span>
              {records.delegated
                ? t(
                    "Records assigned to you will appear here.",
                    "分配给您的病历将显示在这里。",
                    "ستظهر هنا السجلات المسندة إليك.",
                  )
                : t(
                    "Your uploads and their processing status will appear here.",
                    "上传的文件及其处理状态将显示在这里。",
                    "ستظهر هنا ملفاتك وحالة معالجتها.",
                  )}
            </span>
          </section>
        )}
        {records.documents.map((d) => (
          <section
            id={`work-${d.id}`}
            tabIndex={-1}
            key={d.id + "-" + d.revision}
          >
            {records.delegated && (
              <p>
                <bdi>{records.patient}</bdi>
              </p>
            )}
            <div className="record-meta">
              {d.mime.startsWith("image/") ? (
                <FileImage aria-hidden />
              ) : (
                <FileText aria-hidden />
              )}
              <strong>
                {d.mime.split("/")[1]?.replace("plain", "txt").toUpperCase()}
              </strong>
              <time dateTime={new Date(d.uploaded * 1000).toISOString()}>
                {new Intl.DateTimeFormat(lang, {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "UTC",
                }).format(d.uploaded * 1000)}{" "}
                UTC
              </time>
            </div>
            <h2
              id={d.decision ? `decision-${d.decision}` : undefined}
              tabIndex={-1}
            >
              {d.status === "pending"
                ? t("Processing", "处理中", "قيد المعالجة")
                : d.status === "failed"
                  ? t(
                      "Processing failed · excluded from guides",
                      "处理失败 · 未用于指南",
                      "تعذرت المعالجة · مستبعد من الأدلة",
                    )
                  : d.status === "accepted"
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
                          : t(
                              "Check this date",
                              "核对此日期",
                              "تحقق من التاريخ",
                            )}
            </h2>
            <div className="record-actions">
              <a href={endpoint + "/" + d.id}>
                {t("Download original", "下载原件", "تنزيل الأصل")} · {d.mime}
              </a>
              {(d.mime === "image/jpeg" || d.mime === "image/png") &&
                d.status !== "pending" && (
                  <RecordPhoto path={endpoint + "/" + d.id} mime={d.mime} />
                )}
            </div>
            {d.rows.length > 0 && (
              <article>
                <h3>
                  {t(
                    "Extracted rows · check against the original",
                    "提取行 · 请核对原文",
                    "صفوف مستخرجة · راجع الأصل",
                  )}
                </h3>
                {d.rows.map((r) => (
                  <p key={r.start} dir="auto">
                    {r.dateText} · {r.name} · {r.value} {r.unit} ·{" "}
                    {r.uncertain
                      ? t("Uncertain", "不确定", "غير مؤكد")
                      : t("Reported", "已报告", "مذكور")}
                  </p>
                ))}
                <small>
                  {t(
                    "Row dates are independent of the report date.",
                    "每行日期独立于报告日期。",
                    "تواريخ الصفوف مستقلة عن تاريخ التقرير.",
                  )}
                </small>
              </article>
            )}
            <ReviewHistory
              current={d.status === "accepted" ? d.decision : null}
              history={d.history}
            />
            {d.reviewer && (
              <p>
                {t("Reviewed by", "审核人", "راجعه")} {d.reviewer}
              </p>
            )}
            {d.assigned && (
              <p>
                {t("Shared for review with", "已分享审核", "مشارَك للمراجعة مع")}{" "}
                {d.assigned}
              </p>
            )}
            {(d.status === "review" || d.status === "accepted") &&
              managers.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  disabled={busy}
                  onClick={() =>
                    save(
                      {
                        kind: "assignReview",
                        grant: m.id,
                        document: d.id,
                        revision: d.revision,
                      },
                      t("Review assigned", "已分配审核", "أُسندت المراجعة"),
                    )
                  }
                >
                  {t(
                    "Share original and allow one review by",
                    "分享原件并授权一次审核",
                    "مشاركة الأصل والسماح بمراجعة واحدة من",
                  )}{" "}
                  {m.name}
                </button>
              ))}
            {d.decision &&
              d.status === "accepted" &&
              physicians.map((m) => {
                const prior = d.shares.find(
                  (s) => s.recipient === m.id && s.credential === m.credential,
                );
                return (
                  d.decision && (
                    <ShareSource
                      busy={busy}
                      key={[
                        m.id,
                        m.credential,
                        d.decision,
                        prior?.id,
                        prior?.stopped,
                      ].join("/")}
                      prior={prior}
                      decision={d.decision}
                      physician={m}
                      history={history}
                      save={save}
                    />
                  )
                );
              })}
            {d.extracted && (
              <>
                <ReviewExcerpt busy={busy} source={d} save={save}>
                  <ReportDate row={d} />
                </ReviewExcerpt>
                {!records.delegated && d.status === "accepted" && (
                  <button
                    className="quiet"
                    disabled={busy}
                    type="button"
                    onClick={() =>
                      save(
                        {
                          kind: "dispute",
                          document: d.id,
                          revision: d.revision,
                        },
                        t(
                          "Excluded until reviewed",
                          "已排除，等待审核",
                          "مستبعد حتى المراجعة",
                        ),
                      )
                    }
                  >
                    {t(
                      "Dispute and exclude",
                      "提出争议并排除",
                      "اعتراض واستبعاد",
                    )}
                  </button>
                )}
                {!records.delegated && d.status === "accepted" && (
                  <button
                    className="quiet"
                    disabled={busy}
                    type="button"
                    onClick={() =>
                      save(
                        {
                          kind: "withdraw",
                          document: d.id,
                          revision: d.revision,
                        },
                        t("Excerpt withdrawn", "已撤回摘录", "تم سحب الاقتباس"),
                      )
                    }
                  >
                    {t("Withdraw excerpt", "撤回摘录", "سحب الاقتباس")}
                  </button>
                )}
              </>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function ReportDate({ row }: { row: RecordsData["documents"][number] }) {
  const { t } = useCopy();
  const ready = useHydrated();
  const [date, setDate] = useState(row.date ?? row.suggested ?? "");
  const [start, setStart] = useState(
    row.date ? row.dateStart : row.suggested ? row.dates[0]?.start : null,
  );
  return (
    <>
      {row.dates.length > 0 && (
        <label>
          {t("Dates in the original", "原文日期", "التواريخ في الأصل")}
          <select
            disabled={!ready}
            name="dateStart"
            value={start ?? ""}
            onChange={(e) => {
              const match = row.dates.find(
                (d) => String(d.start) === e.target.value,
              );
              setStart(match?.start ?? null);
              if (match) setDate(match.iso);
            }}
          >
            <option value="">
              {t(
                "Choose a date or enter one below",
                "选择日期或在下方输入",
                "اختر تاريخًا أو اكتبه أدناه",
              )}
            </option>
            {row.dates.map((d) => (
              <option key={d.start} value={d.start}>
                {d.original} · {d.iso}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        {t("Report date", "报告日期", "تاريخ التقرير")}
        <input
          disabled={!ready}
          name="date"
          type="date"
          value={date}
          required
          onChange={(e) => {
            setStart(null);
            setDate(e.target.value);
          }}
        />
      </label>
      <small>
        {t(
          "Check which date belongs to the report. Editing the date records a manual correction.",
          "请核对报告日期。编辑将记录为手动更正。",
          "تحقق من تاريخ التقرير. يُسجّل تعديل التاريخ كتصحيح يدوي.",
        )}
      </small>
    </>
  );
}
