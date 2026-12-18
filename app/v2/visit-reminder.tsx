import { useCopy } from "./language";
import type { CaseData, Save } from "./plan";

export function VisitReminder({
  data,
  id,
  at,
  save,
  busy,
  now,
}: {
  data: CaseData;
  id: string;
  at: string;
  save: Save;
  busy: boolean;
  now: number;
}) {
  const { t, lang, live } = useCopy();
  const reminder = data.reminders.find((row) => row.visit === id);
  if (reminder?.state === "sent")
    return (
      <p>
        {live
          ? t(
              "Reminder submitted for delivery.",
              "提醒已提交。",
              "تم إرسال التذكير.",
            )
          : t(
              "Reminder simulated. No email sent.",
              "已模拟提醒，未发送邮件。",
              "تمت محاكاة التذكير دون إرسال بريد.",
            )}
      </p>
    );
  if (Date.parse(at) <= now) return null;
  if (reminder?.state === "pending")
    return (
      <div>
        <p>
          {live
            ? t("Reminder due", "提醒时间", "موعد التذكير")
            : t(
                "Simulated reminder due",
                "模拟提醒时间",
                "موعد التذكير التجريبي",
              )}{" "}
          {new Date(reminder.due * 1000).toLocaleString(lang, {
            timeZone: "UTC",
          })}{" "}
          UTC
        </p>
        <button
          type="button"
          disabled={busy}
          className="quiet"
          onClick={() =>
            save(
              {
                kind: "cancelReminder",
                reminder: reminder.id,
                confirmed: true,
              },
              t("Reminder cancelled", "已取消提醒", "ألغي التذكير"),
            )
          }
        >
          {t("Cancel reminder", "取消提醒", "إلغاء التذكير")}
        </button>
      </div>
    );
  return (
    <div>
      {reminder && (
        <p>
          {t("This reminder stopped.", "提醒已停止。", "توقف هذا التذكير.")}
        </p>
      )}
      {data.alerts ? (
        <button
          type="button"
          className="quiet"
          disabled={busy}
          onClick={() =>
            save(
              { kind: "remind", visit: id, confirmed: true },
              t("Reminder requested", "已请求提醒", "طُلب التذكير"),
            )
          }
        >
          {live
            ? t("Request email reminder", "请求邮件提醒", "طلب تذكير بالبريد")
            : Date.parse(at) - now <= 172800000
              ? t(
                  "Simulate a reminder now",
                  "立即模拟提醒",
                  "محاكاة تذكير الآن",
                )
              : t(
                  "Simulate a reminder 48 hours before",
                  "提前 48 小时模拟提醒",
                  "محاكاة تذكير قبل 48 ساعة",
                )}
        </button>
      ) : (
        <a href="/settings">
          {live
            ? t(
                "Email reminders require a verified mailbox",
                "邮件提醒需要验证邮箱",
                "تتطلب التذكيرات بريدًا موثّقًا",
              )
            : t(
                "Enable simulated alerts to schedule a reminder",
                "启用模拟通知后可设置提醒",
                "فعّل التنبيهات التجريبية لجدولة تذكير",
              )}
        </a>
      )}
    </div>
  );
}
