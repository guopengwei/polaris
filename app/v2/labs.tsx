import { useState } from "react";
import { getBiomarkerDescription } from "~/lib/clinical/biomarkers";
import { assessment, type Lab, labSeries } from "~/lib/v2/lab-series";
import { EvidenceLink, type Space, useInsightAction } from "./insight-actions";
import { interval, LabChart } from "./lab-chart";
import { LabEntryForm } from "./lab-entry-form";
import { LabSparkline } from "./lab-sparkline";
import { useCopy } from "./language";
export function Labs(props: Space & { rows: Lab[] }) {
  const { t } = useCopy();
  const action = useInsightAction(props);
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState(false);
  const groups = labSeries(props.rows);
  const shown = groups.filter(
    (g) =>
      (!only || g.attention) &&
      g.rows.some((r) =>
        [r.name, r.normalized, r.panel, r.unit]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
  );
  const labels = {
    above_range: t("Above range", "高于范围", "فوق النطاق"),
    below_range: t("Below range", "低于范围", "تحت النطاق"),
    within_range: t("Within range", "范围内", "ضمن النطاق"),
    flagged: t("Flagged", "已标记", "بعلامة"),
    not_assessed: t("Not assessed", "未评估", "غير مقيّم"),
    qualitative: "",
  };
  const attention = t("Needs attention", "需关注", "يحتاج إلى انتباه");
  const result = t("Result", "结果", "النتيجة");
  const sections = [
    attention,
    t("Cancer biomarkers", "肿瘤标志物", "مؤشرات الأورام"),
    t("Treatment monitoring", "治疗监测", "متابعة العلاج"),
    t("Other results", "其他结果", "نتائج أخرى"),
  ];
  return (
    <div className="clinical">
      <section>
        <div className="insight-bar">
          <h2>
            {t("Readings", "检测结果", "القراءات")} · {props.rows.length}
          </h2>
          <a href={`/cases/${props.caseId}/records`}>
            {t(
              "Review or extract from Records",
              "核对或提取病历",
              "مراجعة السجلات أو الاستخراج",
            )}
          </a>
        </div>
        <LabEntryForm action={action} />
        {action.notice}
        <div className="insight-bar">
          <input
            type="search"
            aria-label={t("Search tests", "搜索项目", "بحث في الفحوصات")}
            placeholder={t(
              "Test, panel or unit",
              "检测、组合或单位",
              "الفحص أو المجموعة أو الوحدة",
            )}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <label>
            <input
              type="checkbox"
              checked={only}
              onChange={(e) => setOnly(e.target.checked)}
            />
            {t("Flagged only", "仅标记结果", "المعلّمة فقط")} (
            {groups.filter((g) => g.attention).length})
          </label>
        </div>
        {!shown.length && (
          <p>
            {t(
              "No readings to show. Add a result or check the accepted excerpts in Records.",
              "暂无结果。请添加或核对病历摘录。",
              "لا قراءات للعرض. أضف نتيجة أو راجع المقتطفات.",
            )}
          </p>
        )}
      </section>
      {sections.map((title, i) => {
        const matches = shown.filter((g) => g.section === i);
        return (
          matches.length > 0 && (
            <section key={title}>
              <h2>
                {title} · {matches.length}
              </h2>
              {matches.map((g) => {
                const { first } = g;
                const description = getBiomarkerDescription(first.normalized);
                return (
                  <article key={g.key}>
                    <div className="insight-bar">
                      <strong>
                        <bdi>
                          {first.name} {first.panel}
                        </bdi>
                      </strong>
                      <LabSparkline series={g} />
                      <bdi>
                        {g.rows
                          .filter((r) => r.date === first.date)
                          .map((r) => r.token)
                          .join(" / ")}{" "}
                        {first.unit}
                      </bdi>
                    </div>
                    {g.conflict && (
                      <p className="attention">
                        {t(
                          "Different values on the same day. Check the sources before comparing.",
                          "同日结果不一致，请先核对来源。",
                          "قيم مختلفة في نفس اليوم. راجع المصادر قبل المقارنة.",
                        )}
                      </p>
                    )}
                    {description && (
                      <details>
                        <summary>
                          {t(
                            "About this test (English)",
                            "项目说明（英文）",
                            "عن الفحص (بالإنجليزية)",
                          )}
                        </summary>
                        <p lang="en" dir="ltr">
                          {description}
                        </p>
                      </details>
                    )}
                    <LabChart series={g} />
                    <div className="history-scroll">
                      <table>
                        <caption>
                          {t("History", "历史记录", "السجل")} · {g.rows.length}
                        </caption>
                        <thead>
                          <tr>
                            {[
                              t("Date", "日期", "التاريخ"),
                              result,
                              t("Range", "范围", "النطاق"),
                              t("Source", "来源", "المصدر"),
                            ].map((h) => (
                              <th key={h}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {g.rows.map((r) => (
                            <tr key={r.id}>
                              <td>
                                {r.date ??
                                  t(
                                    "Date unknown",
                                    "日期未知",
                                    "التاريخ غير معروف",
                                  )}
                              </td>
                              <td>
                                <strong>
                                  <bdi>
                                    {r.token} {r.unit}
                                  </bdi>
                                </strong>
                                <br />
                                {r.uncertain &&
                                  t("Uncertain · ", "不确定 · ", "غير مؤكد · ")}
                                {labels[assessment(r)]}
                                {r.flag && (
                                  <div className="attention">
                                    {t(
                                      "Source flag",
                                      "原文标记",
                                      "علامة المصدر",
                                    )}{" "}
                                    · <bdi>{r.flag}</bdi>
                                  </div>
                                )}
                              </td>
                              <td>
                                <span className="mobile-range">
                                  {t("Range", "范围", "النطاق")} ·{" "}
                                </span>
                                <bdi dir="ltr">{interval(r)}</bdi>
                              </td>
                              <td>
                                {r.origin === "manual" ? (
                                  <>
                                    {t("Manual", "手动", "يدوي")}
                                    <button
                                      type="button"
                                      className="quiet"
                                      disabled={action.busy}
                                      onClick={() =>
                                        action.submit(`labs/${r.id}/remove`)
                                      }
                                    >
                                      {t("Remove", "移除", "إزالة")}
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    {r.origin === "automatic"
                                      ? t("Automatic", "自动", "تلقائي")
                                      : t(
                                          "Gemini · check source",
                                          "Gemini · 请核对",
                                          "Gemini · راجع المصدر",
                                        )}
                                    <EvidenceLink
                                      caseId={props.caseId}
                                      source={{
                                        decision: r.decision!,
                                        quote: r.quote!,
                                        date: r.report!,
                                        dateKind: r.dateKind,
                                        automatic: r.automatic ?? false,
                                      }}
                                    />
                                    <small>
                                      {r.start}–{r.end}
                                    </small>
                                  </>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </article>
                );
              })}
            </section>
          )
        );
      })}
    </div>
  );
}
