import { useEffect, useRef, useState } from "react";
import { useHydrated } from "~/hooks/use-hydrated";
import type { insights } from "~/lib/v2/analysis.server";
import type { readInsightTool } from "~/lib/v2/case-insights.server";
import { guideDisclosure, recordDateLabel } from "~/lib/v2/guide-evidence";
import type { guideReaders } from "~/lib/v2/guide-sharing.server";
import { GeminiPanel } from "./gemini-questions";
import { GuideLanguages } from "./guide-languages";
import { GuideComparison, ShareGuide } from "./guide-sharing";
import { GuidelineReview } from "./guideline-review";
import { useCopy } from "./language";
import type { Save } from "./plan";
import { RecordAssistant } from "./record-assistant";
import { ExcerptLocation } from "./review-excerpt";
import { useViewPost } from "./session-view";
import { TrialsExplorer } from "./trials-explorer";
export function Insights({
  tool,
  data,
  managers,
  readers,
  exact,
  caseId,
  save,
  refresh,
  busy,
}: {
  tool?: Awaited<ReturnType<typeof readInsightTool>>;
  exact: boolean;
  managers: { id: string; name: string }[];
  readers: Awaited<ReturnType<typeof guideReaders>>;
  data: Awaited<ReturnType<typeof insights>>;
  caseId: string;
  save: Save;
  refresh: () => Promise<void>;
  busy: boolean;
}) {
  const { t, lang, live } = useCopy();
  const viewPost = useViewPost();
  const [failed, setFailed] = useState(false);
  const key = useRef("");
  const ready = useHydrated();
  const [buying, setBuying] = useState(false);
  const current = data.runs.some(
    (r) =>
      r.snapshot === data.snapshot &&
      (r.state === "published" || r.state === "reserved"),
  );
  const freeRetry = data.runs.some(
    (r) => r.snapshot === data.snapshot && r.recoverable === 1,
  );
  const pending = data.runs.some(
    (r) =>
      r.translations.some((item) => item.state === "pending") ||
      r.state === "reserved" ||
      (r.pdf === "pending" && r.citations.length > 0),
  );
  const polls = useRef(0);
  useEffect(() => {
    if (!pending) {
      polls.current = 0;
      return;
    }
    const timer = setInterval(() => {
      if (polls.current++ < 12 && navigator.onLine) void refresh();
      else clearInterval(timer);
    }, 2500);
    return () => clearInterval(timer);
  }, [pending, refresh]);
  const root = `/cases/${caseId}/insights`;
  const switcher = !exact && (
    <div className="insight-bar tool-switch">
      <a href={root} aria-current={!tool ? "page" : undefined}>
        {t("Guides", "指南", "الأدلة")}
      </a>
      <a
        href={`${root}?tool=trials`}
        aria-current={tool?.tool === "trials" ? "page" : undefined}
      >
        {t("Clinical Trials", "临床试验", "التجارب السريرية")}
      </a>
      <a
        href={`${root}?tool=assistant`}
        aria-current={tool?.tool === "assistant" ? "page" : undefined}
      >
        {t("Record Assistant", "病历助手", "مساعد السجلات")}
      </a>
    </div>
  );
  const shared = { caseId, save, busy, refresh };
  if (!exact && tool) {
    const key = [caseId, tool.data.snapshot, tool.data.current?.id, lang].join(
      "/",
    );
    return (
      <>
        {switcher}
        {tool.tool === "assistant" ? (
          <RecordAssistant
            key={`${key}:${tool.data.current?.revision}`}
            {...shared}
            data={tool.data}
          />
        ) : (
          <TrialsExplorer key={key} {...shared} data={tool.data} />
        )}
      </>
    );
  }
  return (
    <>
      {switcher}
      {!exact && (
        <GuidelineReview
          caseId={caseId}
          snapshot={data.snapshot}
          suggested={data.suggestedGuideline}
          save={save}
          busy={busy}
        />
      )}
      {!exact && (
        <GuideComparison
          caseId={caseId}
          editions={data.runs.flatMap((r) =>
            r.artifact && r.published && r.citations.length
              ? [
                  {
                    id: r.id,
                    artifact: r.artifact,
                    published: r.published,
                    citations: r.citations.map((c) => ({
                      target: "decision-" + c.decision,
                      quote: c.quote,
                      date: c.date,
                      helper: !!c.helper,
                      automatic: c.automatic,
                      dateKind: c.dateKind,
                    })),
                  },
                ]
              : [],
          )}
        />
      )}
      <div className="columns">
        <div>
          {live && (
            <GeminiPanel
              key={caseId}
              caseId={caseId}
              busy={!ready || busy}
              save={save}
              sources={data.runs.flatMap((run) => {
                const artifact = run.artifact;
                return !run.historical && artifact
                  ? run.citations.map((c) => ({
                      artifact,
                      decision: c.decision,
                      quote: c.quote,
                      date: c.date,
                    }))
                  : [];
              })}
            />
          )}
          <section>
            <h2>{t("Care Guide", "照护指南", "دليل الرعاية")}</h2>
            <p>
              {live
                ? t(
                    "Your private guide collects excerpts from your records. It does not interpret your results.",
                    "私人指南汇集病历中的摘录，不解读结果。",
                    "يجمع دليلك الخاص مقتطفات من سجلاتك ولا يفسّر النتائج.",
                  )
                : t(
                    "Only you see a guide until you share a copy. This demo uses confirmed excerpts without clinical interpretation or real payment.",
                    "分享副本前，只有您可以查看指南。演示仅使用已确认的摘录，无临床解读或真实付款。",
                    "تظهر لك الأدلة وحدك حتى تشارك نسخة. يستخدم العرض مقتطفات مؤكدة دون تفسير طبي أو دفع حقيقي.",
                  )}
            </p>
            <p>
              {live
                ? t("Guide credits", "指南积分", "رصيد الدليل")
                : t("Simulated credits", "模拟积分", "رصيد تجريبي")}{" "}
              · {data.available}{" "}
              <a href="/settings#billing">
                {t("Credit history", "积分记录", "سجل الرصيد")}
              </a>
            </p>
            {exact ? (
              <a href={`/cases/${caseId}/insights`}>
                {t("All guides", "全部指南", "كل الأدلة")}
              </a>
            ) : !data.snapshot ? (
              <a href={`/cases/${caseId}/records`}>
                {live
                  ? t(
                      "Add a dated record",
                      "添加有日期的病历",
                      "إضافة سجل مؤرخ",
                    )
                  : t(
                      "Review a source in Records",
                      "前往病历核对来源",
                      "راجع مصدرًا في السجلات",
                    )}
              </a>
            ) : current ? (
              <p>
                {t(
                  "A guide for these sources is already listed.",
                  "已列出基于这些来源的指南。",
                  "دليل هذه المصادر مدرج بالفعل.",
                )}
              </p>
            ) : freeRetry ? (
              <p>
                {t(
                  "A free retry is available below.",
                  "下方可免费重试一次。",
                  "يمكنك إعادة المحاولة مجانًا أدناه.",
                )}
              </p>
            ) : data.available > 0 ? (
              <button
                type="button"
                disabled={busy || pending}
                onClick={() => {
                  if (data.snapshot)
                    void save(
                      {
                        kind: "guide",
                        snapshot: data.snapshot,
                        language: lang,
                        version: "simulation-v1",
                        price: 1,
                      },
                      t("Guide requested", "已请求生成指南", "طُلب الدليل"),
                    );
                }}
              >
                {live
                  ? t(
                      "Create guide · 1 credit",
                      "创建指南 · 1 积分",
                      "إنشاء دليل · رصيد واحد",
                    )
                  : t(
                      "Create guide · 1 simulated credit",
                      "创建指南 · 1 模拟积分",
                      "إنشاء دليل · رصيد تجريبي واحد",
                    )}
              </button>
            ) : live ? (
              <p>
                {t(
                  "No guide credits left. Contact your account issuer.",
                  "指南积分不足，请联系账号管理员。",
                  "نفد رصيد الأدلة. تواصل مع مسؤول الحساب.",
                )}
              </p>
            ) : (
              <>
                <p>
                  {t(
                    "One credit costs 100 simulated US cents. No money changes hands.",
                    "每个积分需 100 模拟美分。不涉及真实付款。",
                    "تكلفة الرصيد الواحد 100 سنت أمريكي تجريبي. لن تُدفع أموال حقيقية.",
                  )}
                </p>
                <button
                  type="button"
                  disabled={!ready || pending || buying}
                  onClick={async () => {
                    setBuying(true);
                    key.current ||= crypto.randomUUID();
                    const body = key.current;
                    const send = () =>
                      viewPost("/settings/fixture-credit", { body });
                    try {
                      const response = await send().catch(send);
                      if (response.status === 409) key.current = "";
                      if (!response.ok) throw new Error();
                      await refresh();
                      key.current = "";
                      setFailed(false);
                    } catch {
                      setFailed(true);
                    } finally {
                      setBuying(false);
                    }
                  }}
                >
                  {t(
                    "Add one simulated credit",
                    "添加一个模拟积分",
                    "إضافة رصيد تجريبي واحد",
                  )}
                </button>
              </>
            )}
            {failed && (
              <p role="alert">
                {t(
                  "Could not confirm credit",
                  "无法确认积分",
                  "تعذر تأكيد الرصيد",
                )}
              </p>
            )}
          </section>
        </div>
        <div>
          {data.runs.map((run) => {
            const evidence = guideDisclosure(
              lang,
              run.omitted,
              run.citations.some((c) => c.automatic),
            );
            return (
              <section key={run.id}>
                <h2>
                  {run.state === "reserved"
                    ? t("Preparing", "准备中", "قيد التحضير")
                    : run.timedOut === 1
                      ? t(
                          "Guide timed out. No charge.",
                          "指南生成超时，未收费。",
                          "انتهت مهلة إعداد الدليل دون رسوم.",
                        )
                      : run.state === "interrupted"
                        ? t(
                            "Service interrupted. No charge.",
                            "服务中断，未收费。",
                            "انقطعت الخدمة دون رسوم.",
                          )
                        : run.state === "failed"
                          ? t(
                              "Could not verify the evidence. Credit released.",
                              "证据核查失败，积分已退回。",
                              "تعذر التحقق من الأدلة. أعيد الرصيد.",
                            )
                          : !run.citations.length
                            ? t(
                                "Evidence changed",
                                "证据已更改",
                                "تغيرت الأدلة",
                              )
                            : t(
                                "What the record says",
                                "病历原文",
                                "ما ورد في السجل",
                              )}
                </h2>
                {run.citations.length > 0 && (
                  <>
                    <p>{evidence.scope}</p>
                    <p>{evidence.omissions}</p>
                  </>
                )}
                {run.historical && run.citations.length > 0 && (
                  <p>
                    {t(
                      "Earlier guide. This copy covers only the sources reviewed at the time. Later records are missing.",
                      "早期指南。此版本仅包括当时核对过的来源，不包含后续病历。",
                      "دليل سابق يقتصر على المصادر التي روجعت حينها ولا يشمل السجلات اللاحقة.",
                    )}
                  </p>
                )}
                {run.refresh === 1 && (
                  <p>
                    {t(
                      "Updated for changed sources · no charge",
                      "来源变更后免费更新",
                      "تحديث للمصادر المتغيرة دون رسوم",
                    )}
                  </p>
                )}
                {run.operatorRetry === 1 && (
                  <p>
                    {t(
                      "Free retry started by Operator",
                      "操作员已发起免费重试",
                      "بدأ المشغّل إعادة المحاولة مجانًا",
                    )}
                  </p>
                )}
                {run.recoverable === 1 && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        save(
                          { kind: "recover", run: run.id },
                          t(
                            "Retry requested",
                            "已请求重试",
                            "طُلبت إعادة المحاولة",
                          ),
                        )
                      }
                    >
                      {t("Retry for free", "免费重试", "أعد المحاولة مجانًا")}
                    </button>
                    {run.operatorTicket && run.operatorExpires ? (
                      <article>
                        <p>
                          {t(
                            "Operator can retry until",
                            "操作员可重试至",
                            "يمكن للمشغّل إعادة المحاولة حتى",
                          )}{" "}
                          {new Date(run.operatorExpires * 1000).toLocaleString(
                            lang,
                          )}{" "}
                          · <bdi>{run.operatorTicket.slice(0, 8)}</bdi>
                        </p>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (!run.operatorTicket) return;
                            return save(
                              {
                                kind: "cancelOperator",
                                ticket: run.operatorTicket,
                              },
                              t(
                                "Permission withdrawn",
                                "已撤回权限",
                                "سُحب الإذن",
                              ),
                            );
                          }}
                        >
                          {t(
                            "Withdraw retry permission",
                            "撤回重试权限",
                            "اسحب إذن إعادة المحاولة",
                          )}
                        </button>
                      </article>
                    ) : (
                      run.canAskOperator === 1 && (
                        <details>
                          <summary>
                            {t(
                              "Get help with this retry",
                              "获取重试帮助",
                              "طلب المساعدة في إعادة المحاولة",
                            )}
                          </summary>
                          <p>
                            {t(
                              "Operator will see a request number and expiry time only. Your case, report and balance stay private. You can withdraw permission before the retry starts.",
                              "操作员只能看到请求编号和截止时间，无法查看病例、报告或余额。重试开始前可撤回权限。",
                              "يرى المشغّل رقم الطلب ووقت انتهاء الإذن فقط. تظل حالتك وتقريرك ورصيدك خاصة. يمكنك سحب الإذن قبل بدء المحاولة.",
                            )}
                          </p>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              save(
                                {
                                  kind: "requestOperator",
                                  run: run.id,
                                  operator: "operator",
                                },
                                t(
                                  "Retry permission granted",
                                  "已授权重试",
                                  "مُنح إذن إعادة المحاولة",
                                ),
                              )
                            }
                          >
                            {t(
                              "Allow Operator one free retry for 15 minutes",
                              "允许操作员在 15 分钟内免费重试一次",
                              "اسمح للمشغّل بمحاولة مجانية واحدة خلال ١٥ دقيقة",
                            )}
                          </button>
                        </details>
                      )
                    )}
                    {managers.map((m) => (
                      <button
                        type="button"
                        key={m.id}
                        disabled={busy}
                        onClick={() =>
                          save(
                            {
                              kind: "assignRecovery",
                              grant: m.id,
                              run: run.id,
                            },
                            t(
                              "Retry assigned",
                              "已分配重试",
                              "أُسندت إعادة المحاولة",
                            ),
                          )
                        }
                      >
                        {t(
                          "Allow a free retry without sharing results with",
                          "授权免费重试且不共享结果",
                          "السماح بإعادة المحاولة مجانًا دون مشاركة النتائج مع",
                        )}{" "}
                        {m.name}
                      </button>
                    ))}
                  </>
                )}
                {run.artifact && run.published && (
                  <a href={`/cases/${caseId}/insights/${run.artifact}`}>
                    {new Date(run.published * 1000).toISOString()}
                  </a>
                )}
                {run.citations.length > 0 && run.pdf === "ready" && (
                  <a href={`/api/cases/${caseId}/pdf/${run.artifact}`}>
                    {t("Download PDF", "下载 PDF", "تنزيل PDF")}
                  </a>
                )}
                {run.citations.length > 0 && run.pdf === "failed" && (
                  <p>
                    {t("PDF unavailable", "PDF 暂不可用", "ملف PDF غير متوفر")}
                  </p>
                )}
                {!run.historical && run.citations.length > 0 && (
                  <GuideLanguages run={run} busy={busy} save={save} />
                )}
                {run.citations.map((c) => (
                  <article key={c.decision}>
                    <small>
                      {c.automatic
                        ? t("Auto-selected", "自动选取", "اختيار تلقائي")
                        : c.helper
                          ? t("Helper confirmed", "协助者已确认", "أكد المساعد")
                          : t(
                              "Patient confirmed",
                              "患者已确认",
                              "أكد المريض",
                            )}{" "}
                      · {c.dateKind && recordDateLabel(c.dateKind, lang)}{" "}
                      {c.date}
                    </small>
                    <blockquote dir="auto">{c.quote}</blockquote>
                    {c.revision !== null && (
                      <small>
                        {evidence.revision} {c.revision}
                      </small>
                    )}
                    {c.start !== null && (
                      <p>
                        <ExcerptLocation start={c.start} quote={c.quote} />
                      </p>
                    )}
                    {evidence.rows(c) && <p>{evidence.rows(c)}</p>}
                    <a href={`/cases/${caseId}/records#decision-${c.decision}`}>
                      {t(
                        "See source in Records",
                        "查看病历核对详情",
                        "عرض المراجعة في السجلات",
                      )}
                    </a>{" "}
                    <a href={`/api/cases/${caseId}/documents/${c.document}`}>
                      {t("Download source", "下载来源", "تنزيل المصدر")}
                    </a>
                  </article>
                ))}
                {run.citations.length > 0 && (
                  <ShareGuide
                    readers={readers.filter((r) => r.artifact === run.artifact)}
                    save={save}
                    busy={busy}
                    caseId={caseId}
                  />
                )}
                {run.citations.length > 0 && (
                  <p>
                    {t(
                      "What is unclear? Ask your care team how these excerpts relate to the rest of the report.",
                      "还有什么不清楚？请向医疗团队询问这些摘录与报告其他内容的关系。",
                      "ما الذي لا يزال غير واضح؟ اسأل فريقك كيف ترتبط هذه المقتطفات ببقية التقرير.",
                    )}
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
