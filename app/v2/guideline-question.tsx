import { useState } from "react";
import { useCopy } from "./language";
import type { Save } from "./plan";

export function Question({
  text,
  save,
  busy,
}: {
  text: string;
  save: Save;
  busy: boolean;
}) {
  const { t } = useCopy();
  const [saved, setSaved] = useState(false);
  const done = t(
    "Saved to Care Plan",
    "已保存到照护计划",
    "حُفظ في خطة الرعاية",
  );
  return (
    <div className="guideline-question">
      <strong>{t("Ask your care team", "向医疗团队提问", "اسأل فريقك")}</strong>
      <p dir="auto">{text}</p>
      {saved ? (
        <p role="status">{done}</p>
      ) : (
        <button
          type="button"
          className="quiet"
          disabled={busy}
          onClick={async () => {
            if (await save({ kind: "question", text }, done)) setSaved(true);
          }}
        >
          {t(
            "Save question to Care Plan",
            "将问题保存到照护计划",
            "حفظ السؤال في خطة الرعاية",
          )}
        </button>
      )}
    </div>
  );
}
