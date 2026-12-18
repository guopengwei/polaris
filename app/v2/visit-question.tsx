import { useState } from "react";
import {
  detectAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { reviewedUpdate } from "~/lib/v2/drafts";
import { useCopy } from "./language";
import type { CaseData, Save } from "./plan";

type Props = {
  id: string;
  text: string;
  data: CaseData & { id: string };
  busy: boolean;
  save: Save;
};

export function VisitQuestion({
  asked,
  current,
  ...props
}: Props & { asked: boolean; current: boolean }) {
  const { id, text, data, busy, save } = props;
  const { t, lang } = useCopy();
  const readers = data.members.filter((m) => m.circleReader === 1);
  const copies = data.updates.filter((row) => row.question === id);
  const risk = detectAcuteRisk(text);
  return (
    <div>
      {copies.map((copy) => (
        <a key={copy.id} href={`/cases/${data.id}/circle#post-${copy.id}`}>
          {t(
            "View question in Circle",
            "在亲友圈查看问题",
            "عرض السؤال في الدائرة",
          )}
          {" · "}
          <bdi>
            {[data.access.patient, ...copy.readers.map((m) => m.name)].join(
              " · ",
            )}
          </bdi>
        </a>
      ))}
      {!current ? (
        <p>{t("Previous version", "先前版本", "نسخة سابقة")}</p>
      ) : (
        <>
          <p>
            {asked
              ? t(
                  "Asked · Hidden from visit preparation",
                  "已提问 · 不再列入就诊准备",
                  "طُرح السؤال · لن يظهر في تحضير الزيارة",
                )
              : t(
                  "On my question list",
                  "在我的问题清单中",
                  "ضمن قائمة أسئلتي",
                )}
          </p>
          <button
            className="quiet"
            type="button"
            disabled={busy}
            onClick={() =>
              save(
                { kind: "question", text, replaces: id, asked: !asked },
                asked
                  ? t(
                      "Added back to visit preparation",
                      "已重新加入就诊准备",
                      "أُعيد إلى تحضير الزيارة",
                    )
                  : t("Marked as asked", "已标为已提问", "تم تسجيل طرح السؤال"),
              )
            }
          >
            {asked
              ? t("Ask again", "再次提问", "طرح السؤال مجددًا")
              : t("Mark as asked", "标为已提问", "تسجيل أنني طرحت السؤال")}
          </button>
          {!asked && risk && <p role="alert">{getAcuteRiskResponse(lang)}</p>}
          {!asked && readers.length > 0 && !risk && (
            <ShareQuestion
              key={JSON.stringify(readers.map((m) => [m.id, m.name, m.scope]))}
              {...props}
              readers={readers}
            />
          )}
        </>
      )}
    </div>
  );
}

function ShareQuestion({
  id,
  text,
  data,
  busy,
  save,
  readers,
}: Props & { readers: CaseData["members"] }) {
  const { t, scope } = useCopy();
  const [chosen, select] = useState<string[]>([]);
  const [confirmed, confirm] = useState(false);
  const recipients = readers.filter((m) => chosen.includes(m.id));
  const reviewed = reviewedUpdate(
    { text, recipients, reviewed: confirmed, confirmed },
    text,
    readers,
  );
  return (
    <details>
      <summary>
        {t("Share this question", "分享此问题", "مشاركة هذا السؤال")}
      </summary>
      <p>
        {t(
          "Only this question is copied to Circle. Marking it as asked keeps the copy there. No care team is alerted.",
          "亲友圈只会收到此问题的副本。标为已提问后，副本仍会保留。不会通知医疗团队。",
          "يُنشر هذا السؤال وحده في الدائرة وتبقى النسخة بعد تسجيل طرحه. لن يُنبه فريق الرعاية.",
        )}
      </p>
      <fieldset disabled={busy}>
        <legend>{t("Choose readers", "选择接收人", "اختيار القراء")}</legend>
        {readers.map((m) => (
          <label key={m.id}>
            <input
              type="checkbox"
              checked={chosen.includes(m.id)}
              disabled={chosen.length >= 12 && !chosen.includes(m.id)}
              onChange={(e) => {
                confirm(false);
                select(
                  e.target.checked
                    ? [...chosen, m.id]
                    : chosen.filter((v) => v !== m.id),
                );
              }}
            />
            <bdi>{m.name}</bdi> · {scope(m.scope)}
          </label>
        ))}
      </fieldset>
      {recipients.length > 0 && (
        <>
          <blockquote dir="auto">{text}</blockquote>
          <p>
            {t("Visible to", "可见范围", "مرئي لـ")}{" "}
            <bdi>
              {[data.access.patient, ...recipients.map((m) => m.name)].join(
                " · ",
              )}
            </bdi>
          </p>
          <label>
            <input
              type="checkbox"
              checked={confirmed}
              disabled={busy}
              onChange={(e) => confirm(e.target.checked)}
            />
            {t(
              "I checked this question and its readers.",
              "我已核对此问题及其接收人。",
              "راجعت هذا السؤال ومن سيقرؤه.",
            )}
          </label>
        </>
      )}
      <button
        type="button"
        disabled={busy || !reviewed}
        onClick={async (e) => {
          const panel = e.currentTarget.closest("details");
          if (
            reviewed &&
            (await save(
              { ...reviewed, kind: "shareQuestion", question: id },
              t(
                "Question shared in Circle",
                "问题已分享至亲友圈",
                "تمت مشاركة السؤال في الدائرة",
              ),
            ))
          ) {
            select([]);
            confirm(false);
            if (panel) panel.open = false;
          }
        }}
      >
        {t("Post question", "发布问题", "نشر السؤال")}
      </button>
    </details>
  );
}
