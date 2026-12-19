import { useState } from "react";
import {
  detectAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { recordDateLabel } from "~/lib/v2/guide-evidence";
import type { guidelineDiscussion } from "~/lib/v2/guideline-review.server";
import { Question } from "./guideline-question";
import type { Review } from "./guideline-review";
import { useCopy } from "./language";
import type { Save } from "./plan";
import { useViewPost } from "./session-view";

type Props = {
  caseId: string;
  guideline: string;
  snapshot: string;
  review: Review;
  busy: boolean;
  save: Save;
};
type Discussion = Awaited<ReturnType<typeof guidelineDiscussion>>;
export function GuidelineDiscussion({
  caseId,
  guideline,
  snapshot,
  review,
  busy,
  save,
}: Props) {
  const { lang, t } = useCopy();
  const post = useViewPost();
  const [selected, select] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState(0);
  const [draft, setDraft] = useState<Discussion | null>(null);
  const urgent = review.sources.some(
    (s) => selected.includes(s.decision) && detectAcuteRisk(s.quote),
  );
  return (
    <details className="guideline-discussion">
      <summary>
        {t(
          "Compare with Gemini",
          "使用 Gemini 对照分析",
          "مقارنة باستخدام Gemini",
        )}
      </summary>
      {draft ? (
        <div>
          <p role="status">
            {t(
              "Private AI draft. Check both quotes and ask your team how they apply. Do not change care based on this comparison.",
              "私人 AI 草稿。请核对两处引文并请医疗团队确认其适用性。请勿据此改变治疗。",
              "مسودة خاصة بالذكاء الاصطناعي. راجع الاقتباسين مع فريقك قبل استخلاص أي نتيجة. لا تغيّر رعايتك بناءً على هذه المقارنة.",
            )}
          </p>
          {draft.findings.map((item) => {
            const source = review.sources.find(
              (s) => s.decision === selected[item.source],
            );
            if (!source) return null;
            const start = source.quote.indexOf(item.quote);
            if (start < 0) return null;
            return (
              <article key={item.heading + item.question}>
                <h3 dir="auto">{item.comparison}</h3>
                <div className="guideline-pair">
                  <div>
                    <a
                      href={`/cases/${caseId}/records#decision-${source.decision}`}
                    >
                      {t("View source", "查看来源", "عرض المصدر")} ·{" "}
                      {recordDateLabel(source.dateKind, lang)}{" "}
                      <bdi>{source.date}</bdi>
                    </a>
                    <blockquote dir="auto">
                      {source.quote.slice(0, start)}
                      <mark>{item.quote}</mark>
                      {source.quote.slice(start + item.quote.length)}
                    </blockquote>
                  </div>
                  <div lang="en" dir="ltr">
                    <strong>
                      <abbr>NCCN</abbr> · {item.heading}
                    </strong>
                    <blockquote>{item.reference}</blockquote>
                  </div>
                </div>
                <Question text={item.question} save={save} busy={busy} />
              </article>
            );
          })}
          <button
            type="button"
            className="quiet"
            disabled={busy}
            onClick={() => {
              setDraft(null);
              select([]);
            }}
          >
            {t("Discard comparison", "丢弃对照分析", "تجاهل المقارنة")}
          </button>
        </div>
      ) : (
        <>
          <p>
            {t(
              "Select up to eight sample excerpts without identifying details. Google Gemini will receive the selected text and guideline to draft a comparison and visit questions. Drafts can be wrong. Only questions you save go to Care Plan.",
              "请选择最多八条不含身份信息的示例摘录。Google Gemini 将接收所选文字和指南，起草对照分析和就诊问题。草稿可能有误。仅您保存的问题会加入照护计划。",
              "اختر حتى ثمانية مقتطفات تجريبية خالية من بيانات الهوية. سيُرسل النص المختار والإرشادات إلى Google Gemini لإعداد مقارنة وأسئلة للزيارة. قد تتضمن المسودة أخطاء. تُضاف الأسئلة التي تحفظها فقط إلى خطة الرعاية.",
            )}
          </p>
          {review.sources.map((source) => (
            <label key={source.decision}>
              <input
                type="checkbox"
                checked={selected.includes(source.decision)}
                disabled={
                  pending ||
                  busy ||
                  (!selected.includes(source.decision) && selected.length >= 8)
                }
                onChange={(e) => {
                  setStatus(0);
                  select(
                    e.target.checked
                      ? [...selected, source.decision]
                      : selected.filter((id) => id !== source.decision),
                  );
                }}
              />
              <span>
                {recordDateLabel(source.dateKind, lang)}{" "}
                <bdi>{source.date}</bdi>
                {source.automatic &&
                  t(" · Auto-selected", " · 自动选取", " · اختيار تلقائي")}
              </span>
              <blockquote dir="auto">{source.quote}</blockquote>
            </label>
          ))}
          {(urgent || status === 422) && (
            <p role="alert">{getAcuteRiskResponse(lang)}</p>
          )}
          {status !== 0 && status !== 422 && (
            <p role="alert">
              {status === 429
                ? t(
                    "Wait a minute and try again.",
                    "请稍等一分钟后重试。",
                    "انتظر دقيقة وحاول مجددًا.",
                  )
                : status === 404 || status === 409
                  ? t(
                      "The records or guideline changed. Refresh Insights.",
                      "病历或指南已变更，请刷新解读页面。",
                      "تغيرت السجلات أو الإرشادات. حدّث الرؤى.",
                    )
                  : t(
                      "No comparison could be verified. Check the selection or try again later.",
                      "无法核实对照分析，请检查所选内容或稍后重试。",
                      "تعذر التحقق من المقارنة. راجع الاختيار أو حاول لاحقًا.",
                    )}
            </p>
          )}
          <button
            type="button"
            disabled={busy || pending || !selected.length || urgent}
            onClick={async () => {
              setPending(true);
              setStatus(0);
              try {
                const response = await post(
                  `/api/cases/${caseId}/guideline-discussion`,
                  {
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      guideline,
                      edition: review.edition,
                      snapshot,
                      decisions: selected,
                      language: lang,
                      consent: true,
                    }),
                  },
                );
                if (!response.ok) setStatus(response.status);
                else setDraft(await response.json());
              } catch {
                setStatus(503);
              } finally {
                setPending(false);
              }
            }}
          >
            {pending
              ? t(
                  "Comparing excerpts…",
                  "正在对照摘录…",
                  "جارٍ مقارنة المقتطفات…",
                )
              : t(
                  "Send selected excerpts to Gemini",
                  "将所选摘录发送给 Gemini",
                  "إرسال المقتطفات المختارة إلى Gemini",
                )}
          </button>
        </>
      )}
    </details>
  );
}
