import type { ReactNode } from "react";
import type { PlanEntry } from "~/lib/v2/commands";
import { contactNumber, currentEntries } from "~/lib/v2/visit";
import { useCopy } from "./language";
import type { CaseData, Save } from "./plan";

type Preference = Extract<
  PlanEntry,
  { kind: "contact" | "goal" | "directive" }
>;

function Contact({ phone, children }: { phone: string; children?: ReactNode }) {
  const { t } = useCopy();
  const number = contactNumber(phone);
  const label = (
    <>
      {children}
      <bdi dir="ltr">{phone}</bdi>
    </>
  );
  return number ? (
    <a className="care-contact" href={"tel:" + number}>
      {label}
    </a>
  ) : (
    <p>
      {label} ·{" "}
      {t(
        "Check this number in Care Plan",
        "请在照护计划中核对号码",
        "تحقق من الرقم في خطة الرعاية",
      )}
    </p>
  );
}

export function CareContacts({ plan }: { plan: CaseData["plan"] }) {
  return currentEntries(plan).map(({ id, entry }) =>
    entry.kind === "contact" ? (
      <Contact key={id} phone={entry.phone}>
        <bdi>{entry.text}</bdi>
      </Contact>
    ) : null,
  );
}

export function Priorities({
  plan,
  root,
  comfort,
}: {
  plan: CaseData["plan"];
  root: string;
  comfort?: boolean;
}) {
  const { t } = useCopy();
  const active = currentEntries(plan);
  const notes = (kind: "goal" | "directive") =>
    active.map(({ entry, id }) =>
      entry.kind === kind ? (
        <a key={id} href={`${root}/plan#entry-${id}`} dir="auto">
          {entry.text}
        </a>
      ) : null,
    );
  return (
    <div className="care-priorities">
      {comfort && (
        <>
          <h2>{t("Comfort Mode", "舒适模式", "وضع الراحة")}</h2>
          <a href="#today-check-in">
            {t(
              "Comfort check-in and urgent help",
              "舒适度记录与紧急帮助",
              "تسجيل الراحة وطلب المساعدة العاجلة",
            )}
          </a>
          <a href="#ask-for-help">
            {t(
              "Ask for a break or other help",
              "请求替班或其他帮助",
              "طلب استراحة أو مساعدة أخرى",
            )}
          </a>
          <CareContacts plan={plan} />
        </>
      )}
      {active.some((r) => r.entry.kind === "goal") && (
        <>
          <h2>{t("What matters to me", "我重视的事", "ما يهمني")}</h2>
          {notes("goal")}
        </>
      )}
      {comfort && active.some((r) => r.entry.kind === "directive") && (
        <>
          <h2>{t("Advance wishes", "预先意愿", "رغبات مسبقة")}</h2>
          {notes("directive")}
        </>
      )}
    </div>
  );
}

export function PreferenceHistory({
  id,
  entry,
  current,
  edit,
  busy,
  save,
}: {
  id: string;
  entry: Preference;
  current: boolean;
  edit: () => void;
  busy: boolean;
  save: Save;
}) {
  const { t } = useCopy();
  return (
    <>
      {entry.kind === "contact" &&
        (current ? (
          <Contact phone={entry.phone} />
        ) : (
          <bdi dir="ltr">{entry.phone}</bdi>
        ))}
      {!current ? (
        <p>
          {entry.retired
            ? t(
                "Removed from current plan",
                "已从当前计划移除",
                "أُزيل من الخطة الحالية",
              )
            : t("Previous version", "先前版本", "نسخة سابقة")}
        </p>
      ) : (
        <>
          <button
            type="button"
            disabled={busy}
            className="quiet"
            onClick={edit}
          >
            {t("Edit entry", "编辑条目", "تعديل الإدخال")}
          </button>
          <details>
            <summary>
              {t(
                "Remove from current plan",
                "从当前计划移除",
                "إزالة من الخطة الحالية",
              )}
            </summary>
            <p>
              {t(
                "This stays in your private history. It will no longer appear on Today or in visit preparation.",
                "此条目保留在私人历史记录中，不再显示于今天或就诊准备。",
                "يبقى هذا الإدخال في سجلك الخاص ولن يظهر في صفحة اليوم أو تحضير الزيارة.",
              )}
            </p>
            <button
              type="button"
              className="quiet"
              disabled={busy}
              onClick={() =>
                save(
                  { ...entry, replaces: id, retired: true },
                  t(
                    "Removed from current plan",
                    "已从当前计划移除",
                    "أُزيل من الخطة الحالية",
                  ),
                )
              }
            >
              {t("Confirm removal", "确认移除", "تأكيد الإزالة")}
            </button>
          </details>
        </>
      )}
    </>
  );
}
