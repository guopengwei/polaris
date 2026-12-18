import type { readRecords } from "~/lib/v2/records.server";
import { useCopy } from "./language";
import { ExcerptLocation } from "./review-excerpt";

type Review = Awaited<
  ReturnType<typeof readRecords>
>["documents"][number]["history"][number];

function Recorded({ at }: { at: number }) {
  const iso = new Date(at * 1000).toISOString();
  return (
    <time className="review-time" dateTime={iso} dir="ltr">
      <span>{iso.slice(0, 10)}</span> <span>{iso.slice(11, 19)} UTC</span>
    </time>
  );
}

function Replies({
  review,
  earlier = false,
}: {
  review: Review;
  earlier?: boolean;
}) {
  const { t } = useCopy();
  if (!review.replies.length) return null;
  const title = earlier
    ? t(
        "Replies to an earlier version",
        "对早期版本的回复",
        "ردود على نسخة سابقة",
      )
    : t("Physician replies", "医生回复", "ردود الأطباء");
  return (
    <section aria-label={title} className="observation">
      <h3>{title}</h3>
      <p>
        <span>
          {t("Source revision", "来源版本", "إصدار المصدر")} {review.revision}
        </span>{" "}
        · <bdi>{review.date}</bdi>
      </p>
      {!earlier && <p dir="auto">{review.quote}</p>}
      {review.replies.map((reply) => (
        <article key={reply.id}>
          <strong>
            <bdi>{reply.author}</bdi>
          </strong>
          <small>
            <Recorded at={reply.recorded} />
          </small>
          <p dir="auto">{reply.text}</p>
        </article>
      ))}
    </section>
  );
}

export function ReviewHistory({
  current,
  history,
}: {
  current: string | null;
  history: Review[];
}) {
  const { t } = useCopy();
  if (!history.length) return null;
  // The history query can observe a correction after the document query.
  // Only show current replies when both reads agree on the newest decision.
  const [latest] = history;
  const active = latest?.id === current ? latest : null;
  return (
    <>
      {active && <Replies review={active} />}
      <details>
        <summary>{t("Review history", "审核历史", "سجل المراجعة")}</summary>
        {history.map((h) => (
          <article key={h.id}>
            <strong>
              {h.kind === "automatic" ? (
                t("Auto-selected", "自动选取", "اختيار تلقائي")
              ) : (
                <bdi>{h.author}</bdi>
              )}
            </strong>
            <small>
              <Recorded at={h.recorded} />
            </small>
            <p dir="auto">
              {h.kind === "dispute" ? (
                t("Disputed", "有争议", "محل خلاف")
              ) : h.kind === "withdraw" ? (
                t("Excerpt removed", "摘录已移除", "تم حذف المقتطف")
              ) : (
                <>
                  {h.originalDate && (
                    <>
                      <bdi>{h.originalDate}</bdi> ·{" "}
                      {h.dateStart !== null
                        ? t("From record", "来自病历", "من السجل")
                        : t("Entered manually", "手动输入", "إدخال يدوي")}{" "}
                      ·{" "}
                    </>
                  )}
                  {h.date} · {h.quote}
                  {h.quote && h.quoteStart !== null && (
                    <>
                      <br />
                      <ExcerptLocation start={h.quoteStart} quote={h.quote} />
                    </>
                  )}
                </>
              )}
            </p>
            {h.id !== latest?.id && <Replies review={h} earlier />}
          </article>
        ))}
      </details>
    </>
  );
}
