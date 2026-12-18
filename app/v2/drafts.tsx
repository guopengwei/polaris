import { useEffect, useState } from "react";
import { useDictation } from "~/hooks/use-dictation";
import { useHydrated } from "~/hooks/use-hydrated";
import { draftReply, reviewedUpdate } from "~/lib/v2/drafts";
import type { readThread } from "~/lib/v2/thread.server";
import { Dictation } from "./dictation";
import { GeminiQuestions } from "./gemini-questions";
import { useCopy } from "./language";
import type { Save } from "./plan";

export function Drafts({
  caseId,
  save,
  busy,
  questions,
  thread,
  readers,
  patient,
}: {
  caseId: string;
  save: Save;
  busy: boolean;
  readers: { id: string; name: string }[];
  patient: string;
  thread: Awaited<ReturnType<typeof readThread>>;
  questions: { id: string; text: string }[];
}) {
  const { t, lang, live } = useCopy();
  const ready = useHydrated();
  const [text, setText] = useState("");
  const [clear, setClear] = useState<string | null>(null);
  const [review, setReview] = useState(false);
  // A live refresh may deliver a commit before the HTTP response. Keep
  // retries bound to the exact reviewed text, language and prior revision.
  const [preview, setPreview] = useState<{
    text: string;
    language: typeof lang;
    after: string | null;
  } | null>(null);
  const final = preview?.text ?? "";
  const [recipients, select] = useState<typeof readers>([]);
  const [confirmed, confirm] = useState(false);
  const share = reviewedUpdate(
    { text: final, recipients, reviewed: review, confirmed },
    text,
    readers,
  );
  const [audienceChanged, setAudienceChanged] = useState(false);
  useEffect(() => {
    if (
      recipients.some(
        (m) => !readers.some((a) => a.id === m.id && a.name === m.name),
      )
    ) {
      select([]);
      confirm(false);
      setAudienceChanged(true);
    }
  }, [readers, recipients]);
  function edit(value: string) {
    setText(value);
    setAudienceChanged(false);
    setReview(false);
    setPreview(null);
    select([]);
    confirm(false);
  }
  const voice = useDictation({
    caseId,
    purpose: "visit",
    busy,
    onStart: () => edit(text),
    onText: (words) => edit((text + " " + words).trim()),
  });
  const { listening, stop } = voice;
  const reply = draftReply(text, lang);
  return (
    <section>
      <h2>{t("Visit companion", "就诊助手", "مرافق الزيارة")}</h2>
      <p>
        {t(
          "Only you can see this draft. It disappears when you leave unless you save it. Local prompts have no clinical review.",
          "仅您可见。离开此页后，未保存的草稿将消失。本地提示未经临床审核。",
          "هذه المسودة لك فقط. تختفي عند المغادرة ما لم تحفظها. أسئلة محلية دون مراجعة سريرية.",
        )}
      </p>
      {thread.turns.length > 0 && (
        <details>
          <summary>
            {t(
              "Private companion history",
              "私密对话记录",
              "سجل المحادثات الخاص",
            )}
          </summary>
          <p>
            {t(
              "Your last 20 saved exchanges. Only you can see them.",
              "最近保存的 20 条对话，仅自己可见。",
              "آخر 20 محادثة محفوظة. لا يراها سواك.",
            )}
          </p>
          <ol>
            {thread.turns.map((turn) => (
              <li key={turn.id}>
                <p dir="auto">{turn.text}</p>
                <blockquote dir="auto" lang={turn.language}>
                  {turn.reply}
                </blockquote>
              </li>
            ))}
          </ol>
          <label>
            <input
              type="checkbox"
              checked={clear !== null && clear === thread.head}
              onChange={(e) => setClear(e.target.checked ? thread.head : null)}
            />
            {t(
              "Remove all saved exchanges, including older ones. Shared copies stay in Circle.",
              "删除所有已保存的对话，包括较早的记录。已分享的副本仍保留在亲友圈。",
              "حذف كل المحادثات المحفوظة بما فيها القديمة. تبقى النسخ المشتركة في الدائرة.",
            )}
          </label>
          <button
            type="button"
            className="quiet"
            disabled={!clear || clear !== thread.head || busy || listening}
            onClick={async () => {
              if (
                clear &&
                clear === thread.head &&
                (await save(
                  { kind: "clearThread", confirmed: true, after: clear },
                  t(
                    "Private history cleared",
                    "已清除私密记录",
                    "تم مسح السجل الخاص",
                  ),
                ))
              )
                setClear(null);
            }}
          >
            {t("Clear private history", "清除私密记录", "مسح السجل الخاص")}
          </button>
        </details>
      )}
      {questions.length > 0 && (
        <details>
          <summary>
            {t("My visit questions", "我的就诊问题", "أسئلتي للزيارة")}
          </summary>
          <ol>
            {questions.map((q) => (
              <li key={q.id} dir="auto">
                {q.text}
              </li>
            ))}
          </ol>
        </details>
      )}
      <p role={reply.urgent ? "alert" : "status"}>{reply.text}</p>
      <label>
        {t("Visit recall", "就诊回顾", "تذكّر الزيارة")}
        <textarea
          readOnly={!ready || (busy && !!final)}
          value={text}
          onChange={(e) => {
            if (listening) stop();
            edit(e.target.value);
          }}
          maxLength={2000}
        />
      </label>
      <p className="urgent">
        {t(
          "For urgent help, call local emergency services. Don’t wait here.",
          "如需紧急帮助，请立即拨打当地急救电话。",
          "اتصل بالطوارئ المحلية عند الحاجة العاجلة. لا تنتظر هنا.",
        )}
      </p>
      <Dictation voice={voice} length={text.length} />
      <label>
        <input
          type="checkbox"
          disabled={
            !ready ||
            !text.trim() ||
            listening ||
            busy ||
            reply.urgent ||
            text.length > 2000
          }
          checked={review}
          onChange={(e) => {
            setReview(e.target.checked);
            if (!e.target.checked) {
              setPreview(null);
              select([]);
              confirm(false);
            }
          }}
        />
        {t(
          "I checked the wording, numbers and units. Only I can see this.",
          "我已核实文字、数字及单位。仅自己可见。",
          "راجعت النص والأرقام والوحدات. لي فقط.",
        )}
      </label>
      <button
        type="button"
        disabled={
          !!preview ||
          !review ||
          !text.trim() ||
          listening ||
          reply.urgent ||
          text.length > 2000 ||
          busy
        }
        onClick={() => {
          const value = text.trim();
          setText(value);
          setPreview({ text: value, language: lang, after: thread.head });
        }}
      >
        {t("Preview draft", "预览草稿", "معاينة المسودة")}
      </button>
      <button
        type="button"
        className="quiet"
        disabled={busy && !!final}
        onClick={() => {
          stop();
          edit("");
        }}
      >
        {t("Discard", "丢弃", "تجاهل")}
      </button>
      {final && <blockquote dir="auto">{final}</blockquote>}
      {live && preview && review && !listening && !reply.urgent && (
        <details key={final}>
          <summary>
            {t(
              "Prepare questions with Gemini",
              "使用 Gemini 准备问题",
              "تحضير أسئلة مع Gemini",
            )}
          </summary>
          <GeminiQuestions
            text={final}
            caseId={caseId}
            busy={busy}
            save={save}
          />
        </details>
      )}
      {preview && (
        <button
          type="button"
          disabled={
            busy || listening || !review || reply.urgent || final !== text
          }
          onClick={async () => {
            if (
              await save(
                {
                  kind: "saveTurn",
                  ...preview,
                  reviewed: true,
                },
                t(
                  "Saved to private history",
                  "已保存至私密记录",
                  "تم الحفظ في السجل الخاص",
                ),
              )
            )
              edit("");
          }}
        >
          {t("Save to private history", "保存至私密记录", "حفظ في السجل الخاص")}
        </button>
      )}
      {final && audienceChanged && (
        <p role="alert">
          {t(
            "The audience changed. Select the recipients again before posting.",
            "接收人已变更。请重新选择后再发布。",
            "تغير المستلمون. حددهم من جديد قبل النشر.",
          )}
        </p>
      )}
      {final && readers.length > 0 && (
        <details>
          <summary>
            {t(
              "Share a reviewed copy in Circle",
              "在亲友圈分享已核对的副本",
              "مشاركة نسخة مُراجعة في الدائرة",
            )}
          </summary>
          <fieldset disabled={busy}>
            <legend>
              {t(
                "People who can see the copy",
                "副本可见范围",
                "من يمكنه رؤية النسخة",
              )}
            </legend>
            <p>{patient}</p>
            {readers.map((m) => (
              <label key={m.id}>
                <input
                  type="checkbox"
                  checked={recipients.some((v) => v.id === m.id)}
                  onChange={(e) => {
                    setAudienceChanged(false);
                    confirm(false);
                    select(
                      e.target.checked
                        ? [...recipients, m]
                        : recipients.filter((v) => v.id !== m.id),
                    );
                  }}
                />
                {m.name}
              </label>
            ))}
          </fieldset>
          <label>
            <input
              type="checkbox"
              checked={confirmed}
              disabled={busy || !recipients.length}
              onChange={(e) => confirm(e.target.checked)}
            />
            {t(
              "I checked the recipients and the exact text above. This posts a copy, with no plan changes.",
              "我已核对收件人及上方原文。只发布副本，不更改计划。",
              "راجعت المستلمين والنص أعلاه. ستُنشر نسخة دون تغيير الخطة.",
            )}
          </label>
          <button
            type="button"
            disabled={!share || busy || listening || !review}
            onClick={async () => {
              if (
                share &&
                (await save(
                  share,
                  t(
                    "Copy shared in Circle",
                    "副本已分享至亲友圈",
                    "نُشرت النسخة في الدائرة",
                  ),
                ))
              )
                edit("");
            }}
          >
            {t("Post reviewed copy", "发布已核对的副本", "نشر النسخة المراجعة")}
          </button>
        </details>
      )}
    </section>
  );
}
