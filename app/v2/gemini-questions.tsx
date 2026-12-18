import { useRef, useState } from "react";
import { useHydrated } from "~/hooks/use-hydrated";
import {
  detectAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { useCopy } from "./language";
import type { Save } from "./plan";
import { useViewPost } from "./session-view";

type Props = { caseId: string; busy: boolean; save: Save };
type Source = { artifact: string; decision: string };
type Suggestion = { question: string; quote: string };
export function GeminiQuestions({
  caseId,
  busy,
  save,
  text,
  source,
}: Props & { text: string; source?: Source }) {
  const { lang, t } = useCopy();
  const post = useViewPost();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(0);
  const [items, setItems] = useState<Suggestion[]>([]);
  const lock = useRef(false);
  if (!text.trim()) return null;
  if (detectAcuteRisk(text))
    return <p role="alert">{getAcuteRiskResponse(lang)}</p>;
  return (
    <div className="gemini-questions">
      <p>
        {t(
          "Only the sample text below will be sent to Google Gemini. Remove identifying details first. Suggestions are private drafts and may be wrong.",
          "仅将下方示例文字发送至 Google Gemini。请先删除身份信息。建议为私人草稿，可能有误。",
          "سيُرسل النص التجريبي أدناه فقط إلى Google Gemini. أزل معلومات الهوية أولاً. المقترحات مسودات خاصة وقد تخطئ.",
        )}
      </p>
      <blockquote dir="auto">{text}</blockquote>
      <button
        type="button"
        disabled={busy || pending || items.length > 0}
        onClick={async () => {
          if (lock.current) return;
          lock.current = true;
          setPending(true);
          setFailed(0);
          try {
            const r = await post("/api/cases/" + caseId + "/visit-questions", {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                text,
                source,
                language: lang,
                consent: true,
              }),
            });
            if (!r.ok) {
              setFailed(r.status);
              return;
            }
            const data = (await r.json()) as { questions: Suggestion[] };
            setItems(data.questions);
          } catch {
            setFailed(503);
          } finally {
            lock.current = false;
            setPending(false);
          }
        }}
      >
        {pending
          ? t("Drafting questions…", "正在拟定问题…", "جارٍ إعداد الأسئلة…")
          : t(
              "Send to Gemini and draft questions",
              "发送给 Gemini 并拟定问题",
              "إرسال إلى Gemini لصياغة أسئلة",
            )}
      </button>
      {failed !== 0 && (
        <p role="alert">
          {failed === 422
            ? getAcuteRiskResponse(lang)
            : failed === 429
              ? t(
                  "Please wait a minute before trying again.",
                  "请稍等一分钟后重试。",
                  "انتظر دقيقة قبل المحاولة مجددًا.",
                )
              : t(
                  "No questions available. Check your source or try again later.",
                  "无法生成问题，请检查来源或稍后重试。",
                  "لا توجد أسئلة متاحة. راجع المصدر أو حاول لاحقًا.",
                )}
        </p>
      )}
      {items.length > 0 && (
        <>
          <p role="status">
            {t(
              "Review each question against its quote. Save only what you want to ask. Nothing has been shared with your Circle.",
              "请对照原文核对每个问题，仅保存您想问的问题。未向亲友圈分享。",
              "راجع كل سؤال مع الاقتباس واحفظ ما تريد طرحه فقط. لم تتم المشاركة مع الدائرة.",
            )}
          </p>
          {items.map((item) => (
            <Review key={item.question} item={item} busy={busy} save={save} />
          ))}
          <button
            className="quiet"
            type="button"
            disabled={busy}
            onClick={() => setItems([])}
          >
            {t("Dismiss suggestions", "收起建议", "إغلاق المقترحات")}
          </button>
        </>
      )}
    </div>
  );
}
function Review({
  item,
  save,
  busy,
}: {
  item: Suggestion;
  save: Save;
  busy: boolean;
}) {
  const { lang, t } = useCopy();
  const [value, edit] = useState(item.question);
  const [saved, setSaved] = useState(false);
  const urgent = detectAcuteRisk(value);
  const done = t(
    "Saved to Care Plan",
    "已保存到照护计划",
    "حُفظ في خطة الرعاية",
  );
  return (
    <article>
      <blockquote dir="auto">{item.quote}</blockquote>
      <label>
        {t("Suggested question", "建议问题", "سؤال مقترح")}
        <textarea
          dir="auto"
          value={value}
          maxLength={2000}
          readOnly={busy || saved}
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      {urgent && <p role="alert">{getAcuteRiskResponse(lang)}</p>}
      {saved ? (
        <p role="status">{done}</p>
      ) : (
        <button
          type="button"
          disabled={busy || !value.trim() || !!urgent}
          onClick={async () => {
            if (await save({ kind: "question", text: value.trim() }, done))
              setSaved(true);
          }}
        >
          {t(
            "Save question to Care Plan",
            "将问题保存到照护计划",
            "حفظ السؤال في خطة الرعاية",
          )}
        </button>
      )}
    </article>
  );
}

export function GeminiPanel({
  sources,
  ...props
}: Props & { sources: (Source & { date: string; quote: string })[] }) {
  const { t } = useCopy();
  const ready = useHydrated();
  const [id, select] = useState("");
  const [note, edit] = useState("");
  const selected = sources.find((s) => s.decision === id);
  const text = id ? (selected?.quote ?? "") : note;
  return (
    <section>
      <h2>
        {t("Prepare with Gemini", "使用 Gemini 准备就诊", "استعد مع Gemini")}
      </h2>
      <p>
        {t(
          "Turn a sample note or a confirmed guide excerpt into questions for your next visit. No diagnosis or treatment recommendations.",
          "将示例笔记或已确认的指南摘录转为下次就诊的问题。不提供诊断或治疗建议。",
          "حوّل ملاحظة تجريبية أو مقتطفًا مؤكدًا إلى أسئلة لزيارتك المقبلة. لا تشخيص أو توصيات علاجية.",
        )}
      </p>
      {sources.length > 0 && (
        <label>
          {t("Source", "来源", "المصدر")}
          <select
            value={selected?.decision ?? ""}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">{t("My note", "我的笔记", "ملاحظتي")}</option>
            {sources.map((s) => (
              <option key={s.decision} value={s.decision}>
                {s.date} · {s.quote.slice(0, 65)}
              </option>
            ))}
          </select>
        </label>
      )}
      {!selected && (
        <label>
          {t("Sample visit note", "示例就诊笔记", "ملاحظة زيارة تجريبية")}
          <textarea
            readOnly={!ready}
            value={note}
            dir="auto"
            onChange={(e) => {
              select("");
              edit(e.target.value);
            }}
            maxLength={2000}
          />
        </label>
      )}
      <GeminiQuestions
        key={JSON.stringify([props.caseId, id, selected?.artifact, text])}
        {...props}
        text={text}
        source={
          selected
            ? { artifact: selected.artifact, decision: selected.decision }
            : undefined
        }
      />
    </section>
  );
}
