import { useRef, useState } from "react";
import type { teamInbox } from "~/lib/v2/team.server";
import { useCopy } from "./language";
import { useViewPost } from "./session-view";

type Item = Awaited<ReturnType<typeof teamInbox>>[number];
function Timestamp({ seconds }: { seconds: number }) {
  const iso = new Date(seconds * 1000).toISOString();
  return (
    <time dir="ltr" dateTime={iso}>
      {iso.slice(0, 16).replace("T", " ")} UTC
    </time>
  );
}
export function TeamItem({
  item,
  inbox = false,
  refresh,
}: {
  item: Item;
  inbox?: boolean;
  refresh: () => Promise<void>;
}) {
  const { t } = useCopy();
  const viewPost = useViewPost();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const confirmation = useRef<HTMLInputElement>(null);
  const [key] = useState(() => crypto.randomUUID());
  const offered = item.state === "offered";
  const replacement = item.state === "backupOffer";
  const fields = [
    ["situation", t("Situation", "现状", "الحالة")],
    ["background", t("Background", "背景", "الخلفية")],
    ["assessment", t("Assessment", "评估", "التقييم")],
    ["recommendation", t("Recommendation", "建议", "التوصية")],
  ] as const;
  async function submit(input: Record<string, unknown>) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    try {
      const post = () =>
        viewPost(`/api/cases/${item.caseId}/actions`, {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            key: key + "-" + input.kind,
            input: { item: item.id, revision: item.revision, ...input },
          }),
        });
      const response = await post().catch(post);
      setError(!response.ok);
      await refresh();
    } catch {
      setError(true);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  const acknowledged = item.state === "acknowledged";
  const target = "follow-up-" + item.id;
  const title = target + "-title";
  const status = replacement
    ? t(
        "Backup requested · original deadline",
        "请求后备人员 · 原截止时间",
        "طلب بديل · الموعد الأصلي",
      )
    : offered
      ? t("Handoff offered", "待接受交接", "تسليم معروض")
      : item.handoffStatus === "accepted"
        ? t("Handoff accepted", "已接受交接", "تم قبول التسليم")
        : acknowledged
          ? t("Acknowledged", "已确认", "تم الاستلام")
          : item.state === "overdue"
            ? t("Overdue", "已逾期", "متأخر")
            : t("Awaiting acknowledgment", "等待确认", "بانتظار التأكيد");
  const responsibility = t(
    "You remain responsible until acceptance.",
    "对方接受前仍由您负责。",
    "تبقى المسؤولية عليك حتى القبول.",
  );
  return (
    <article id={target} tabIndex={-1} aria-labelledby={title}>
      <h2 id={title}>
        {inbox ? (
          <a href={`/cases/${item.caseId}#${target}`}>
            <span>
              <bdi>{item.patient}</bdi> ·{" "}
              {t("Open check-in", "查看记录", "فتح السجل")} ·{" "}
              <bdi>{item.id.slice(0, 8)}</bdi>
            </span>
          </a>
        ) : (
          <bdi>{item.patient}</bdi>
        )}
      </h2>
      <strong>
        {item.urgent
          ? t("Urgent", "紧急", "عاجل")
          : t("Follow-up", "跟进", "متابعة")}{" "}
        · {status}
      </strong>
      {!offered && !acknowledged && (
        <p>
          {t("Drill deadline", "演练截止时间", "موعد التمرين")}{" "}
          <bdi>{new Date(item.due * 1000).toISOString()}</bdi>
        </p>
      )}
      <p>
        {item.assignee ? (
          <>
            {t("Assigned to", "负责人", "المسؤول")} <bdi>{item.assignee}</bdi>
          </>
        ) : (
          t("No current coverage", "当前无人值守", "لا توجد تغطية حالية")
        )}{" "}
        · {t("Waiting since submission", "提交后已等待", "الوقت منذ الإرسال")}{" "}
        {item.waitMinutes} {t("min", "分钟", "دقيقة")}
      </p>
      <blockquote className="observation">
        <small>
          <bdi>{item.patient}</bdi> · <Timestamp seconds={item.recorded} />
        </small>
        <p dir="auto">{item.text}</p>
      </blockquote>
      {acknowledged && item.handoffStatus === "pending" && (
        <p>
          {t("Handoff offered to", "已发出交接给", "عُرض التسليم على")}{" "}
          <bdi>{item.backupName}</bdi>. {responsibility}
        </p>
      )}
      {item.handoffStatus === "unavailable" && (
        <p>
          {t(
            "Recipient unavailable. You remain responsible.",
            "接收人已不可用，仍由您负责。",
            "المستلم غير متاح. تبقى المسؤولية عليك.",
          )}
        </p>
      )}
      {offered && (
        <p>
          {t(
            "The sender remains responsible until you accept.",
            "您接受前仍由发送人负责。",
            "تبقى المسؤولية على المرسل حتى تقبل.",
          )}
        </p>
      )}
      {item.handoffStatus === "unverified" && (
        <p>
          {t(
            "Handoff details could not be verified. You remain responsible.",
            "无法核实交接信息。仍由您负责。",
            "تعذر التحقق من تفاصيل التسليم. تبقى المسؤولية عليك.",
          )}
        </p>
      )}
      {item.offeredAt !== null && (
        <p>
          {t("Handoff from", "交接人", "التسليم من")}{" "}
          <bdi>{item.offeredBy}</bdi> · <Timestamp seconds={item.offeredAt} />
          {item.acceptedAt !== null && (
            <>
              <br />
              {t("Accepted at", "接受时间", "وقت القبول")}{" "}
              <Timestamp seconds={item.acceptedAt} />
            </>
          )}
        </p>
      )}
      {item.situation && (
        <dl>
          {fields.map(([name, label]) => (
            <div key={name}>
              <dt>{label}</dt>
              <dd dir="auto">{item[name]}</dd>
            </div>
          ))}
        </dl>
      )}
      {item.backup && acknowledged && (
        <details>
          <summary>
            {t("Offer handoff to", "交接给", "عرض التسليم إلى")}{" "}
            <bdi>{item.backupName}</bdi>
          </summary>
          <p>{responsibility}</p>
          <form
            key={item.backup}
            onChangeCapture={(event) => {
              if (
                event.target instanceof HTMLTextAreaElement &&
                confirmation.current
              )
                confirmation.current.checked = false;
            }}
            onSubmit={(e) => {
              e.preventDefault();
              void submit({
                kind: "handoff",
                backup: item.backup,
                reviewed: true,
                ...Object.fromEntries(new FormData(e.currentTarget)),
              });
            }}
          >
            {fields.map(([name, label]) => (
              <label key={name}>
                {label}
                <textarea required maxLength={2000} name={name} />
              </label>
            ))}
            <label>
              <input ref={confirmation} type="checkbox" required />
              {t(
                "I checked the observation and recipient.",
                "我已核对记录及接收人。",
                "راجعت الملاحظة والمستلم.",
              )}
            </label>
            <p id={target + "-review"}>
              <bdi>{item.patient}</bdi> · {t("Send to", "发送给", "إرسال إلى")}{" "}
              <bdi>{item.backupName}</bdi>
            </p>
            <button
              disabled={busy}
              type="submit"
              aria-describedby={target + "-review"}
            >
              {t("Send handoff", "发送交接", "إرسال التسليم")}
            </button>
          </form>
        </details>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          await submit({
            kind: replacement
              ? "acceptBackup"
              : offered
                ? "takeover"
                : acknowledged
                  ? "respond"
                  : "acknowledge",
            ...(acknowledged && { text: form.get("text") }),
            ...(replacement && { request: item.backupRequest, reviewed: true }),
          });
        }}
      >
        {replacement && (
          <label>
            <input type="checkbox" required />
            {t(
              "I reviewed this check-in and can take responsibility for",
              "我已核对此记录，可以负责跟进",
              "راجعت هذا السجل ويمكنني تحمّل مسؤولية متابعة",
            )}{" "}
            <bdi>{item.patient}</bdi>
          </label>
        )}
        {acknowledged && (
          <label>
            {t("Reviewed reply to", "已审阅回复给", "رد تمت مراجعته إلى")}{" "}
            <bdi>{item.patient}</bdi>
            <textarea name="text" required maxLength={2000} />
          </label>
        )}
        {offered && (
          <strong>
            <bdi>{item.patient}</bdi> ·{" "}
            {t("Review before accepting", "接受前请核对", "راجع قبل القبول")}
          </strong>
        )}
        <button type="submit" disabled={busy} aria-describedby={title}>
          {acknowledged
            ? t(
                "Share reply and resolve",
                "分享回复并完成",
                "مشاركة الرد وإغلاق",
              )
            : replacement
              ? t(
                  "Accept backup responsibility",
                  "接受后备跟进",
                  "قبول مسؤولية المتابعة البديلة",
                )
              : offered
                ? t("Accept responsibility", "接受交接", "قبول المسؤولية")
                : t("Acknowledge", "确认接收", "تأكيد الاستلام")}
        </button>
        {error && (
          <p role="alert">
            {t(
              "Could not confirm. Refresh to check.",
              "无法确认，请刷新。",
              "تعذر التأكيد. حدّث الصفحة.",
            )}
          </p>
        )}
      </form>
    </article>
  );
}
