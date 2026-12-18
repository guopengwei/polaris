import type { insights } from "~/lib/v2/analysis.server";
import { useCopy } from "./language";
import type { Save } from "./plan";

const languages = { en: "English", zh: "中文", ar: "العربية" };
type Run = Awaited<ReturnType<typeof insights>>["runs"][number];

export function GuideLanguages({
  run,
  busy,
  save,
}: {
  run: Run;
  busy: boolean;
  save: Save;
}) {
  const { t } = useCopy();
  const artifact = run.artifact;
  if (!artifact) return null;
  return (
    <details>
      <summary>{t("Compare languages", "对照语言", "مقارنة اللغات")}</summary>
      <p>
        {t(
          "Free demo glossary. Only complete sample phrases can be translated. The original guide and PDF stay unchanged.",
          "免费演示词表仅翻译完整示例。原版指南和 PDF 保持不变。",
          "قاموس تجريبي مجاني يترجم العبارات النموذجية الكاملة فقط. يبقى الدليل وملف PDF الأصليان دون تغيير.",
        )}
      </p>
      {(["en", "zh", "ar"] as const).map((language) => {
        const item = run.translations.find((row) => row.requested === language);
        if (!item)
          return (
            <button
              type="button"
              className="quiet"
              disabled={busy}
              key={language}
              onClick={() =>
                save(
                  { kind: "translateGuide", artifact, language },
                  t("Language requested", "已请求翻译", "طُلبت الترجمة"),
                )
              }
            >
              {t("Compare in", "对照", "المقارنة باللغة")} ·{" "}
              {languages[language]}
            </button>
          );
        return (
          <article key={item.id}>
            <h3>{languages[language]}</h3>
            {item.state === "pending" ? (
              <p>
                {t(
                  "Preparing translation",
                  "正在准备翻译",
                  "جارٍ إعداد الترجمة",
                )}
              </p>
            ) : item.state === "ready" ? (
              <>
                <small>
                  {item.source} → {item.effective} · {item.model} {item.version}{" "}
                  ·{" "}
                  {item.generated &&
                    new Date(item.generated * 1000).toISOString()}
                </small>
                {run.citations.map((citation, i) => (
                  <div className="columns" key={citation.decision}>
                    <div>
                      <strong>{t("Original", "原文", "الأصل")}</strong>
                      <p dir="auto">{citation.quote}</p>
                    </div>
                    <div>
                      <strong>
                        {t("Demo translation", "演示翻译", "ترجمة تجريبية")}
                      </strong>
                      <p
                        lang={language}
                        dir={language === "ar" ? "rtl" : "ltr"}
                      >
                        {item.lines[i]}
                      </p>
                    </div>
                  </div>
                ))}
                {item.review ? (
                  <p>{t("Reviewed by you", "您已核对", "راجعتها بنفسك")}</p>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      save(
                        {
                          kind: "confirmTranslation",
                          translation: item.id,
                          confirmed: true,
                        },
                        t("Review recorded", "已记录核对", "سُجّلت المراجعة"),
                      )
                    }
                  >
                    {t(
                      "I compared the wording, numbers and units",
                      "我已核对文字、数值和单位",
                      "قارنت الصياغة والأرقام والوحدات",
                    )}
                  </button>
                )}
              </>
            ) : (
              <p>
                {item.reason === "already-original"
                  ? t(
                      "Already in the requested language. See the original.",
                      "原文已是所选语言，请查看原文。",
                      "الأصل باللغة المطلوبة بالفعل.",
                    )
                  : item.reason === "outside-glossary"
                    ? t(
                        "Outside the sample glossary. Showing the original only.",
                        "超出演示词表，仅显示原文。",
                        "النص خارج القاموس التجريبي. يظهر الأصل فقط.",
                      )
                    : t(
                        "Translation unavailable. The original remains below.",
                        "翻译不可用，下方保留原文。",
                        "الترجمة غير متاحة. الأصل أدناه.",
                      )}
              </p>
            )}
          </article>
        );
      })}
    </details>
  );
}
