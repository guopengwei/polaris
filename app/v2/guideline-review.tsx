import { BookOpenCheck, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useHydrated } from "~/hooks/use-hydrated";
import { recordDateLabel } from "~/lib/v2/guide-evidence";
import { reviewGuidelines } from "~/lib/v2/guideline-catalog";
import type { guidelineReview } from "~/lib/v2/guideline-review.server";
import { GuidelineDiscussion } from "./guideline-discussion";
import { Question } from "./guideline-question";
import { useCopy } from "./language";
import type { Save } from "./plan";
import { useViewPost } from "./session-view";

export type Review = Awaited<ReturnType<typeof guidelineReview>>;
type Props = {
  caseId: string;
  snapshot: string | null;
  suggested: string | null;
  save: Save;
  busy: boolean;
};
type Topic = Review["topics"][number];

function useTopics() {
  const { t } = useCopy();
  return {
    initialEvaluation: [
      t("Diagnosis & workup", "诊断与检查", "التشخيص والفحوص"),
      t(
        "Which findings support my diagnosis, and what is still uncertain?",
        "哪些检查结果支持我的诊断？还有哪些不确定之处？",
        "ما النتائج التي تدعم تشخيصي وما الذي لا يزال غير مؤكد؟",
      ),
    ],
    staging: [
      t("Stage & risk", "分期与风险", "المرحلة والخطر"),
      t(
        "What do we know about the stage or risk group, and how does that affect my options?",
        "目前能确定分期或风险分组吗？这对我的选择有何影响？",
        "ماذا نعرف عن المرحلة أو فئة الخطر وكيف يؤثر ذلك في خياراتي؟",
      ),
    ],
    biomarkers: [
      t("Biomarkers", "生物标志物", "المؤشرات الحيوية"),
      t(
        "Which biomarker results are available, and which could change the plan?",
        "已有的生物标志物结果有哪些？哪些可能改变方案？",
        "ما نتائج المؤشرات الحيوية المتوفرة وأيها قد يغير الخطة؟",
      ),
    ],
    treatment: [
      t("Treatment options", "治疗选择", "خيارات العلاج"),
      t(
        "Which treatment paths apply to my situation, and what are the trade-offs?",
        "哪些治疗路径适合我的情况？各有什么利弊？",
        "ما مسارات العلاج الملائمة لحالتي وما مزاياها وعيوبها؟",
      ),
    ],
    supportiveCare: [
      t("Supportive care", "支持治疗", "الرعاية الداعمة"),
      t(
        "Which symptoms should I report, and who can help me manage them?",
        "哪些症状需要报告？谁能帮助我处理？",
        "ما الأعراض التي عليّ الإبلاغ عنها ومن يمكنه مساعدتي في التعامل معها؟",
      ),
    ],
    followUp: [
      t("Follow-up", "随访", "المتابعة"),
      t(
        "What is the follow-up plan, and how will we review the results?",
        "随访计划是什么？我们将如何核对结果？",
        "ما خطة المتابعة وكيف سنراجع النتائج؟",
      ),
    ],
  } as const;
}

export function GuidelineReview(props: Props) {
  const { lang } = useCopy();
  return (
    <Selection
      key={JSON.stringify([props.caseId, props.snapshot, lang])}
      {...props}
    />
  );
}

function Selection({ caseId, snapshot, suggested, save, busy: saving }: Props) {
  const { t } = useCopy();
  const ready = useHydrated();
  const busy = saving || !ready;
  const post = useViewPost();
  const [guideline, choose] = useState(suggested ?? "");
  const [review, setReview] = useState<Review | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  return (
    <section className="guideline">
      <h2>
        <BookOpenCheck aria-hidden="true" />
        {t("Guideline analysis", "临床指南分析", "تحليل الإرشادات")}
      </h2>
      {!review && (
        <p>
          {t(
            "Compare your records with an NCCN guideline and prepare questions for your care team.",
            "将病历与 NCCN 指南对照，准备就诊问题。",
            "قارن سجلاتك بإرشادات NCCN وجهّز أسئلة لفريقك.",
          )}
        </p>
      )}
      {!snapshot ? (
        <a href={`/cases/${caseId}/records`}>
          {t(
            "Add or review a dated excerpt in Records",
            "前往病历添加或核对有日期的摘录",
            "أضف مقتطفًا مؤرخًا أو راجعه في السجلات",
          )}
        </a>
      ) : (
        <>
          <form
            className="guideline-picker"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!guideline || pending || busy) return;
              setPending(true);
              setError(false);
              try {
                const response = await post(
                  `/api/cases/${caseId}/guideline-review`,
                  {
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ snapshot, guideline }),
                  },
                );
                if (!response.ok) throw new Error();
                setReview(await response.json());
              } catch {
                setError(true);
              } finally {
                setPending(false);
              }
            }}
          >
            <label>
              {t("NCCN guideline", "NCCN 指南", "إرشادات NCCN")}
              <select
                dir="ltr"
                value={guideline}
                disabled={pending || busy}
                onChange={(e) => {
                  choose(e.target.value);
                  setReview(null);
                  setError(false);
                }}
              >
                <option value="">
                  {t("Choose a guideline", "选择指南", "اختر إرشادات")}
                </option>
                {reviewGuidelines.map((id) => (
                  <option key={id} value={id} lang="en">
                    {id}
                  </option>
                ))}
              </select>
            </label>
            {!review && (
              <button type="submit" disabled={busy || pending || !guideline}>
                {pending
                  ? t("Reviewing…", "正在核对…", "جارٍ التحليل…")
                  : t("Review records", "对照病历", "مراجعة السجلات")}
              </button>
            )}
          </form>
          {!review && guideline === suggested && (
            <p>
              {t(
                "Suggested from your condition in Records. Confirm the choice with your care team.",
                "根据您在病历中选择的病情建议。请与医疗团队确认。",
                "اقتراح بناءً على الحالة التي اخترتها في السجلات. تحقق من الاختيار مع فريقك.",
              )}
            </p>
          )}
          {error && (
            <p role="alert">
              {t(
                "Couldn’t load the review. Refresh Insights and check your records.",
                "无法加载分析，请刷新解读页面并核对病历。",
                "تعذر تحميل التحليل. حدّث الرؤى وراجع سجلاتك.",
              )}
            </p>
          )}
          {!review ? (
            <small>
              {t(
                "Private review · No credits used · No data sent to Gemini",
                "仅自己可见 · 不消耗积分 · 不发送至 Gemini",
                "مراجعة خاصة · لا يُخصم رصيد ولا تُرسل بيانات إلى Gemini",
              )}
            </small>
          ) : (
            <Report {...{ review, caseId, save, busy, snapshot, guideline }} />
          )}
        </>
      )}
    </section>
  );
}

function Report({
  review,
  caseId,
  save,
  busy,
  guideline,
  snapshot,
}: Pick<Props, "caseId" | "save" | "busy"> & {
  review: Review;
  snapshot: string;
  guideline: string;
}) {
  const { t, live } = useCopy();
  const labels = useTopics();
  const matched = review.topics.filter((item) => item.matches.length);
  const [active, select] = useState(matched[0] ?? review.topics[0]);
  return (
    <div className="guideline-report">
      <strong dir="ltr" lang="en">
        NCCN {review.version && ` · v${review.version}`}{" "}
        {review.updatedAt && ` · ${review.updatedAt}`}
      </strong>
      <p aria-live="polite">
        {t(
          `Topics mentioned in your excerpts · ${matched.length} of ${review.topics.length}`,
          `摘录中提及的主题 · ${matched.length} / ${review.topics.length}`,
          `الموضوعات المذكورة في المقتطفات · ${matched.length} من ${review.topics.length}`,
        )}
        {" · "}
        {t("Excerpts", "摘录", "المقتطفات")} {review.sources.length}{" "}
        {review.omitted !== null && (
          <>
            {" "}
            · {t("Excluded records", "未收录病历", "السجلات المستبعدة")}{" "}
            {review.omitted}
          </>
        )}
      </p>
      <p>
        {t(
          "Keywords can appear in negative or pending results. Missing words don’t mean missing care. Ask your team which guidance applies.",
          "仅按关键词匹配，也包括阴性或待定结果。未匹配的主题仍可能出现在完整病历中。请由医疗团队判断哪些指南内容适用。",
          "يرصد البحث الكلمات المفتاحية حتى في النتائج السلبية أو المعلقة. قد ترد موضوعات أخرى في السجل الكامل. يحدد فريقك ما ينطبق عليك.",
        )}
      </p>
      {live && (
        <GuidelineDiscussion
          {...{ caseId, guideline, snapshot, review, save, busy }}
        />
      )}
      {active && (
        <div className="guideline-layout">
          <fieldset
            aria-label={t("Guideline topics", "指南主题", "موضوعات الإرشادات")}
          >
            {review.topics.map((topic) => (
              <button
                type="button"
                key={topic.key}
                aria-pressed={topic.key === active.key}
                onClick={() => select(topic)}
              >
                <span>
                  {labels[topic.key][0]}
                  <small>
                    {topic.matches.length
                      ? t("Mentioned", "已提及", "مذكور")
                      : t("To clarify", "待确认", "للاستيضاح")}
                  </small>
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
            ))}
          </fieldset>
          <div className="guideline-detail" aria-live="polite">
            {review.topics.map((topic) => (
              <div hidden={topic !== active} key={topic.key}>
                <h3>{labels[topic.key][0]}</h3>
                <TopicEvidence {...{ topic, caseId, review }} />
                <p lang="en" dir="ltr">
                  <strong>
                    <abbr>NCCN</abbr> · {topic.heading}
                  </strong>
                  {topic.subheading && ` / ${topic.subheading}`}
                </p>
                {topic.passage && (
                  <blockquote lang="en" dir="ltr">
                    {topic.passage}
                  </blockquote>
                )}
                {!topic.passage && topic.subtopics.length > 0 && (
                  <ul dir="ltr" lang="en">
                    {topic.subtopics.map((subtopic) => (
                      <li key={subtopic}>{subtopic}</li>
                    ))}
                  </ul>
                )}
                <Question text={labels[topic.key][1]} save={save} busy={busy} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TopicEvidence({
  topic,
  caseId,
  review,
}: {
  topic: Topic;
  caseId: string;
  review: Review;
}) {
  const { t, lang } = useCopy();
  if (!topic.matches.length)
    return (
      <p>
        {t(
          "No matching terms in the reviewed excerpts. Ask whether this section is relevant to you.",
          "摘录中未匹配到相关词语，请询问本节是否适用于您。",
          "لم تظهر كلمات مطابقة في المقتطفات. اسأل إن كان هذا القسم ينطبق عليك.",
        )}
      </p>
    );
  return (
    <>
      {topic.matches.map(({ index, terms }) => {
        const source = review.sources[index];
        if (!source) return null;
        return (
          <div key={source.decision}>
            <small>
              {source.automatic
                ? t("Auto-selected", "自动选取", "اختيار تلقائي")
                : source.helper
                  ? t("Helper confirmed", "协助者已确认", "أكد المساعد")
                  : t("Patient confirmed", "患者已确认", "أكد المريض")}{" "}
              · {recordDateLabel(source.dateKind, lang)}{" "}
              <bdi>{source.date}</bdi>
            </small>
            <blockquote dir="auto">{source.quote}</blockquote>
            <a href={`/cases/${caseId}/records#decision-${source.decision}`}>
              {t("View source", "查看来源", "عرض المصدر")} ·{" "}
              <bdi>{terms.join(", ")}</bdi>
            </a>
          </div>
        );
      })}
    </>
  );
}
