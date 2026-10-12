import { createRoot } from "react-dom/client";
import { TrialAssessmentProgress } from "../../app/components/dashboard/trials/trial-assessment-progress";
import { I18nProvider } from "../../app/lib/i18n/context";
import { en } from "../../app/lib/i18n/locales/en";
import { trialProgressCopy } from "../../app/lib/i18n/trial-progress-copy";

const lang =
  new URLSearchParams(location.search).get("lang") === "zh" ? "zh" : "en";
const dictionary = {
  ...en,
  dashboard: {
    ...en.dashboard,
    trials: {
      ...en.dashboard.trials,
      resultsExperience: {
        ...en.dashboard.trials.resultsExperience,
        execution: {
          ...en.dashboard.trials.resultsExperience.execution,
          ...trialProgressCopy[lang],
        },
      },
    },
  },
};
const preview = {
  assessed: 12,
  total: 100,
  candidates: Array.from({ length: 3 }, (_, i) => ({
    nctId: `NCT0000000${i + 1}`,
    title:
      lang === "zh"
        ? "合成测试试验：研究资格信息"
        : "Synthetic trial: study screening information",
    rationale:
      lang === "zh"
        ? "这是界面测试数据。需要核实年龄和既往治疗信息。"
        : "Synthetic interface test data. Age and prior treatment details require confirmation.",
    missingInformation:
      lang === "zh" ? ["年龄", "既往治疗"] : ["Age", "Prior treatment"],
  })),
};
createRoot(document.getElementById("root")!).render(
  <I18nProvider language={lang} dictionary={dictionary}>
    <main className="p-6">
      <TrialAssessmentProgress preview={preview} />
    </main>
  </I18nProvider>,
);
