import { useState } from "react";
import type { assignedSources } from "~/lib/v2/attestation.server";
import { useCopy } from "./language";
import { PatientBrief } from "./patient-brief";
import type { Save } from "./plan";
import { ExcerptLocation } from "./review-excerpt";
import { useViewPost } from "./session-view";

export function ReviewSources({
  items,
  caseId,
  save,
  refresh,
  busy,
  patient,
}: {
  items: Awaited<ReturnType<typeof assignedSources>>;
  caseId: string;
  save: Save;
  refresh: () => Promise<void>;
  busy: boolean;
  patient: string;
}) {
  const { t } = useCopy();
  const viewPost = useViewPost();
  const [error, setError] = useState(false);
  return (
    <section>
      <h2>
        {t(
          "Assigned source reviews",
          "分配的病历审核",
          "مراجعات المصادر المسندة",
        )}
      </h2>
      {items.length === 0 && (
        <p>
          {t("No shared sources.", "没有共享来源。", "لا توجد مصادر مشتركة.")}
        </p>
      )}
      {items.map((item) => (
        <article key={item.id} id={`work-${item.id}`} tabIndex={-1}>
          <bdi>{patient}</bdi> · <strong>{item.date}</strong>
          {item.brief && <PatientBrief brief={item.brief} />}
          {item.brief?.history && (
            <a href={`/cases/${caseId}/plan`}>
              {t(
                "View shared treatment history",
                "查看已共享的治疗历史",
                "عرض سجل العلاج المشارَك",
              )}
            </a>
          )}
          <blockquote dir="auto">{item.quote}</blockquote>
          {item.quoteStart !== null && (
            <ExcerptLocation start={item.quoteStart} quote={item.quote} />
          )}
          {item.rows.length > 0 && (
            <div>
              <strong>
                {t(
                  "Extracted rows in this excerpt",
                  "摘录中的提取行",
                  "الصفوف المستخرجة من المقطع",
                )}
              </strong>
              {item.rows.map((r) => (
                <p dir="auto" key={r.start}>
                  {r.dateText} · {r.name} · {r.value} {r.unit} ·{" "}
                  {r.uncertain
                    ? t("Uncertain", "不确定", "غير مؤكد")
                    : t("Reported", "已报告", "مذكور")}
                </p>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={async () => {
              setError(false);
              try {
                const response = await viewPost(
                  `/api/cases/${caseId}/inspect/${item.id}`,
                  {},
                );
                if (!response.ok) throw new Error();
                const url = URL.createObjectURL(await response.blob());
                const link = document.createElement("a");
                link.href = url;
                link.download =
                  item.mime === "application/pdf" ? "sample.pdf" : "sample.txt";
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 10000);
                await refresh();
              } catch {
                setError(true);
              }
            }}
          >
            {t("Inspect original", "检查原件", "فحص الأصل")}
          </button>
          {item.reply ? (
            <p dir="auto">{item.reply}</p>
          ) : (
            item.inspected && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void save(
                    {
                      kind: "attest",
                      assignment: item.id,
                      reviewed: true,
                      reply: String(new FormData(e.currentTarget).get("reply")),
                    },
                    t("Review shared", "审核已共享", "تمت مشاركة المراجعة"),
                  );
                }}
              >
                <label>
                  <input type="checkbox" required />
                  {t(
                    "I inspected the original and verified this excerpt and date.",
                    "我已核查原件、摘录及日期。",
                    "فحصت الأصل وتحققت من المقتطف والتاريخ.",
                  )}
                </label>
                <label>
                  {t("Reviewed reply to", "审核回复给", "رد تمت مراجعته إلى")}{" "}
                  {patient}
                  <textarea name="reply" required maxLength={2000} />
                </label>
                <button disabled={busy} type="submit">
                  {t(
                    "Attest and share reply",
                    "确认并共享回复",
                    "تأكيد ومشاركة الرد",
                  )}
                </button>
              </form>
            )
          )}
        </article>
      ))}
      {error && (
        <p role="alert">
          {t(
            "Source unavailable. Refresh and check access.",
            "来源不可用，请刷新并检查权限。",
            "المصدر غير متاح. تحقق من الصلاحية.",
          )}
        </p>
      )}
    </section>
  );
}
