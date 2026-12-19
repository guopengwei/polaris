import { useState } from "react";
import {
  conditions,
  locations,
  markers,
  registryTerms,
  type Terms,
} from "~/lib/v2/trial-terms";
import type { readTrialSearches } from "~/lib/v2/trials-search.server";
import { Question } from "./guideline-question";
import {
  Consent,
  EvidenceLink,
  FixtureNote,
  SourcePicker,
  type Space,
  useInsightAction,
} from "./insight-actions";
import { useCopy } from "./language";
import type { Save } from "./plan";

type Data = Awaited<ReturnType<typeof readTrialSearches>>;
type Props = Space & { data: Data; save: Save; busy: boolean };
type Study = NonNullable<Data["current"]>["studies"][number];
function StudyCard({ study, space }: { study: Study; space: Props }) {
  const { t, lang, live } = useCopy();
  const { data, caseId } = space;
  const { assessment: a } = study;
  const action = useInsightAction(space);
  const [ids, setIds] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const statuses = {
    aligned: t("Aligned", "相符", "متوافق"),
    potential_conflict: t("Potential conflict", "可能冲突", "تعارض محتمل"),
    unclear: t("Unclear", "不明确", "غير واضح"),
  };
  const directions = {
    inclusion: t("Inclusion", "纳入", "إدراج"),
    exclusion: t("Exclusion", "排除", "استبعاد"),
    unknown: t("Unclear", "不明确", "غير واضح"),
  };
  return (
    <article>
      <a
        href={`https://clinicaltrials.gov/study/${study.nct}`}
        rel="noreferrer"
        referrerPolicy="no-referrer"
        target="_blank"
      >
        {study.nct} · <bdi>{study.title}</bdi>
      </a>
      <p>
        <bdi>
          {[study.status, ...study.phases, study.sponsor]
            .filter(Boolean)
            .join(" · ")}
        </bdi>
      </p>
      <p>
        <bdi>{[...study.conditions, ...study.interventions].join(" · ")}</bdi>
      </p>
      <details>
        <summary>
          {t(
            "Sites and eligibility criteria",
            "地点和资格标准",
            "المواقع ومعايير الأهلية",
          )}
        </summary>
        <p dir="auto">{study.locations.join(" · ")}</p>
        <p>
          <bdi>
            {[study.min, study.max, study.sex].filter(Boolean).join(" · ")}
          </bdi>
        </p>
        <p dir="auto">
          {study.criteria ||
            t("Criteria unavailable", "无资格标准", "المعايير غير متاحة")}
        </p>
        {live && study.criteria.trim() && data.sources.length > 0 && (
          <>
            <SourcePicker
              caseId={caseId}
              sources={data.sources}
              ids={ids}
              onChange={(values) => {
                setIds(values);
                setConsent(false);
              }}
            />
            <p>
              {t(
                "Only the criteria above and checked excerpts go to Google. A new comparison replaces the saved one.",
                "仅发送上述标准和勾选的摘录给 Google。新比较将替换旧结果。",
                "ستصل إلى Google المعايير أعلاه والمقتطفات المحددة فقط. ستحل المقارنة الجديدة محل السابقة.",
              )}
            </p>
            <Consent checked={consent} change={setConsent} />
            <button
              type="button"
              disabled={action.busy || !consent || !ids.length}
              onClick={() => {
                setConsent(false);
                void action.submit(`trials/${data.current?.id}/compare`, {
                  nct: study.nct,
                  prior: a?.version ?? null,
                  language: lang,
                  consent: true,
                  snapshot: data.snapshot,
                  decisions: ids,
                });
              }}
            >
              {t("Compare with Gemini", "用 Gemini 比较", "مقارنة مع Gemini")}
            </button>
            {action.notice}
          </>
        )}
      </details>
      {a && (
        <>
          <strong>
            {t(
              "Gemini · check both quotes",
              "Gemini · 请核对两段引文",
              "Gemini · راجع الاقتباسين",
            )}{" "}
            · {new Date(a.time).toISOString().slice(0, 10)}
          </strong>
          {a.points.map((p) => (
            <div key={p.criterion} className="observation">
              <strong>
                {directions[p.direction]} · {statuses[p.status]}
              </strong>
              <div className="columns">
                <p dir="auto">{p.criterion}</p>
                {p.citation && (
                  <EvidenceLink
                    caseId={caseId}
                    source={{
                      ...p.citation,
                      date: p.citation.report,
                      automatic: false,
                      dateKind: data.sources.find(
                        (s) => s.decision === p.citation?.decision,
                      )?.dateKind,
                    }}
                  />
                )}
              </div>
              <p dir="auto">{p.summary}</p>
              <Question text={p.question} busy={space.busy} save={space.save} />
            </div>
          ))}
        </>
      )}
    </article>
  );
}
export function TrialsExplorer(props: Props) {
  const { t, live } = useCopy();
  const { caseId, data } = props;
  const { current } = data;
  const action = useInsightAction(props);
  const suggested = (Object.keys(conditions) as Terms["condition"][]).find(
    (key) =>
      data.condition?.toLowerCase().includes(conditions[key].toLowerCase()),
  );
  const mentions = markers.filter((m) =>
    data.sources.some((s) => new RegExp(`\\b${m}\\b`).test(s.quote)),
  );
  type Draft = Omit<Terms, "condition"> & {
    condition: Terms["condition"] | "";
  };
  const [terms, setTerms] = useState<Draft>(
    current?.terms ?? {
      condition: suggested ?? "",
      location: "",
      markers: [],
      recruiting: true,
    },
  );
  const [consent, setConsent] = useState(false);
  const change = (fields: Partial<Draft>) => {
    setConsent(false);
    setTerms({ ...terms, ...fields });
  };
  const root = `/cases/${caseId}/insights?tool=trials`;
  const returned = t("Studies returned", "返回研究数", "الدراسات المعروضة");
  const more = t("More results available", "还有更多结果", "توجد نتائج أخرى");
  const stale = t("Records updated", "病历已更新", "تم تحديث السجلات");
  return (
    <div className="clinical">
      <section>
        <h2>{t("Clinical Trials", "临床试验", "التجارب السريرية")}</h2>
        <p>
          {t(
            "Search terms may reveal health information. Searches and AI comparisons are saved privately. A record change hides previous results. Check criteria with the study team. Results cannot confirm eligibility or site availability.",
            "搜索词可能透露健康信息。搜索和 AI 比较会私密保存，病历更改后隐藏。请与研究团队核实条件。结果不能确认资格或地点开放情况。",
            "قد تكشف مصطلحات البحث معلومات صحية. تحفظ الأبحاث والمقارنات بخصوصية وتخفى عند تغيير السجل. راجع المعايير مع فريق الدراسة. لا تؤكد النتائج الأهلية أو توفر المواقع.",
          )}
        </p>
        {data.stale && <p>{stale}</p>}
        {live ? (
          <form
            method="post"
            autoComplete="off"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!consent || !terms.condition) return;
              setConsent(false);
              const id = await action.submit("trials/search", {
                ...terms,
                snapshot: data.snapshot,
                consent: true,
              });
              if (id) location.assign(`${root}&id=${id}`);
            }}
          >
            <div className="insight-bar">
              <label>
                {t("Condition", "疾病", "الحالة")}
                <select
                  required
                  value={terms.condition}
                  onChange={(e) =>
                    change({ condition: e.target.value as Draft["condition"] })
                  }
                >
                  <option value="">
                    {t("Choose a condition", "请选择疾病", "اختر حالة")}
                  </option>
                  {Object.entries(conditions).map(([id, text]) => (
                    <option key={id} value={id}>
                      {text}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("City or country", "城市或国家", "المدينة أو البلد")}
                <select
                  value={terms.location}
                  onChange={(e) =>
                    change({ location: e.target.value as Terms["location"] })
                  }
                >
                  {locations.map((v) => (
                    <option key={v} value={v}>
                      {v || t("Anywhere", "不限", "أي مكان")}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={terms.recruiting}
                  onChange={(e) => change({ recruiting: e.target.checked })}
                />
                {t("Recruiting only", "仅招募中", "تجنيد حالي فقط")}
              </label>
            </div>
            <fieldset>
              <legend>
                {t(
                  "Biomarkers (optional)",
                  "标志物（选填）",
                  "المؤشرات (اختياري)",
                )}
              </legend>
              {mentions.length > 0 && (
                <p>
                  {t(
                    "Mentioned in excerpts",
                    "摘录中提及",
                    "مذكور في المقتطفات",
                  )}{" "}
                  · {mentions.join(", ")}
                </p>
              )}
              <div className="insight-bar">
                {markers.map((m) => (
                  <label key={m}>
                    <input
                      type="checkbox"
                      checked={terms.markers.includes(m)}
                      disabled={
                        !terms.markers.includes(m) && terms.markers.length >= 4
                      }
                      onChange={(e) =>
                        change({
                          markers: e.target.checked
                            ? [...terms.markers, m]
                            : terms.markers.filter((v) => v !== m),
                        })
                      }
                    />
                    {m}
                  </label>
                ))}
              </div>
            </fieldset>
            {terms.condition && (
              <pre dir="ltr">
                {JSON.stringify(
                  registryTerms({ ...terms, condition: terms.condition }),
                  null,
                  2,
                )}
              </pre>
            )}
            <label>
              <input
                type="checkbox"
                disabled={!terms.condition}
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              {t(
                "Send these terms to ClinicalTrials.gov once",
                "同意向 ClinicalTrials.gov 发送一次这些搜索词",
                "إرسال هذه المصطلحات مرة واحدة إلى ClinicalTrials.gov",
              )}
            </label>
            <button
              type="submit"
              disabled={!terms.condition || !consent || action.busy}
            >
              {t(
                "Search ClinicalTrials.gov",
                "搜索 ClinicalTrials.gov",
                "بحث في ClinicalTrials.gov",
              )}
            </button>
            {action.notice}
          </form>
        ) : (
          <FixtureNote />
        )}
      </section>
      <section>
        <h2>{t("Saved searches", "保存的搜索", "عمليات البحث المحفوظة")}</h2>
        {data.history.map((h) => (
          <a key={h.id} href={`${root}&id=${h.id}`}>
            {new Date(h.created * 1000)
              .toISOString()
              .slice(0, 16)
              .replace("T", " ")}{" "}
            {t("UTC", "协调世界时", "التوقيت العالمي")} · {returned}{" "}
            {h.returned} · {h.stale ? stale : t("Current", "当前", "حالي")}
          </a>
        ))}
      </section>
      {current && (
        <section>
          <h2>
            {returned} · {current.studies.length}
          </h2>
          <p>
            {new Date(current.created * 1000).toISOString()} ·{" "}
            <bdi>
              {Object.values(registryTerms(current.terms))
                .filter(Boolean)
                .join(" · ")}
            </bdi>
          </p>
          {!!current.more && <p>{more}</p>}
          {current.studies.map((study) => (
            <StudyCard
              key={study.nct + study.assessment?.version}
              study={study}
              space={props}
            />
          ))}
        </section>
      )}
    </div>
  );
}
