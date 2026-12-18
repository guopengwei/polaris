import { useState } from "react";
import type {
  credentialQueue,
  ownCredential,
} from "~/lib/v2/credentials.server";
import { useCopy } from "./language";
import { ViewField } from "./session-view";

type Candidate = NonNullable<
  Awaited<ReturnType<typeof credentialQueue>>
>[number];
function format(seconds: number, lang: string) {
  return new Date(seconds * 1000).toLocaleString(lang, {
    timeZone: "UTC",
    timeZoneName: "short",
  });
}

export function StaffStanding({
  applicant,
}: {
  applicant: NonNullable<Awaited<ReturnType<typeof ownCredential>>>;
}) {
  const { t, lang, scope } = useCopy();
  return (
    <>
      <h2>{scope(applicant.scope)}</h2>
      {applicant.activeUntil && (
        <p>
          {t("Approved until", "批准有效期至", "الموافقة سارية حتى")}{" "}
          <bdi>{format(applicant.activeUntil, lang)}</bdi>
        </p>
      )}
      {applicant.status === "declined" && (
        <p>
          {t(
            "Last application declined",
            "上次申请已被拒绝",
            "رُفض الطلب السابق",
          )}
        </p>
      )}
      {(applicant.status === "expired" || applicant.status === "withdrawn") && (
        <p>
          {applicant.status === "expired"
            ? t("Approval expired.", "批准已到期。", "انتهت صلاحية الموافقة.")
            : t("Approval withdrawn.", "批准已撤销。", "سُحبت الموافقة.")}{" "}
          {t(
            "You need a new invitation for each case you previously worked on.",
            "再次参与原有病例需要患者重新邀请。",
            "تحتاج إلى دعوة جديدة لكل حالة عملت عليها سابقًا.",
          )}
        </p>
      )}
    </>
  );
}

export function CredentialReview({
  rows,
  requestKey,
}: {
  rows: Candidate[];
  requestKey: string;
}) {
  const { t, scope, lang } = useCopy();
  const [selected, setSelected] = useState<Candidate>();
  const item = rows.find(
    (r) =>
      r.subject === selected?.subject &&
      r.scope === selected.scope &&
      r.application === selected.application &&
      r.previous === selected.previous,
  );
  return (
    <section>
      <h2>{t("Staff drill review", "团队演练审核", "مراجعة طلبات التمرين")}</h2>
      {selected && !item && (
        <p role="alert">
          {t(
            "The application changed. Choose again to review it.",
            "申请已更改，请重新选择并核对。",
            "تغير الطلب. اختره مجددًا للمراجعة.",
          )}
        </p>
      )}
      {!rows.length ? (
        <p>
          {t(
            "No pending applications or active approvals.",
            "暂无待审核申请或有效批准。",
            "لا توجد طلبات معلقة أو موافقات سارية.",
          )}
        </p>
      ) : (
        <form method="post" action="/admin/credential">
          <ViewField />
          <input type="hidden" name="key" value={requestKey} />
          <input type="hidden" name="previous" value={item?.previous ?? ""} />
          <input
            type="hidden"
            name="application"
            value={item?.application ?? ""}
          />
          <label>
            {t("Applicant", "申请人", "مقدم الطلب")}
            <select
              name="subject"
              required
              value={item?.subject ?? ""}
              onChange={(e) =>
                setSelected(rows.find((r) => r.subject === e.target.value))
              }
            >
              <option value="" disabled>
                {t("Choose", "请选择", "اختر")}
              </option>
              {rows.map((row) => (
                <option key={row.subject} value={row.subject}>
                  {row.name} · {scope(row.scope)}
                </option>
              ))}
            </select>
          </label>
          {item && (
            <>
              <p>
                <strong>
                  {item.name} · {scope(item.scope)}
                </strong>
              </p>
              {item.application && item.applied && (
                <p>
                  {t("Applied", "申请时间", "تاريخ الطلب")}{" "}
                  {format(item.applied, lang)} ·{" "}
                  <bdi>{item.application.slice(0, 8)}</bdi>
                </p>
              )}
              {item.activeUntil && (
                <p>
                  {t("Approved until", "批准有效期至", "الموافقة سارية حتى")}{" "}
                  {format(item.activeUntil, lang)}
                </p>
              )}
              {item.activeUntil && (
                <p>
                  {t(
                    "Withdrawal ends current case access. Renewing closes open case views and releases assigned work.",
                    "撤销批准将终止当前病例访问。续期会关闭已打开的病例页面并解除工作分配。",
                    "يسحب الإلغاء الوصول الحالي للحالات. يغلق التجديد صفحات الحالات المفتوحة ويلغي إسناد المهام.",
                  )}
                </p>
              )}
              {item.application && (
                <button type="submit" name="review" value="approve">
                  {t("Approve for one hour", "批准一小时", "اعتماد لمدة ساعة")}
                </button>
              )}
              <button
                type="submit"
                className="quiet"
                name="review"
                value="revoke"
              >
                {item.activeUntil
                  ? item.application
                    ? t(
                        "Withdraw approval and decline renewal",
                        "撤销批准并拒绝续期",
                        "سحب الموافقة ورفض التجديد",
                      )
                    : t("Withdraw approval", "撤销批准", "سحب الاعتماد")
                  : t("Decline application", "拒绝申请", "رفض الطلب")}
              </button>
            </>
          )}
        </form>
      )}
    </section>
  );
}
