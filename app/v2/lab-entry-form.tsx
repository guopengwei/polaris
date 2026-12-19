import { useState } from "react";
import type { Action } from "./insight-actions";
import { useCopy } from "./language";
export function LabEntryForm({ action }: { action: Action }) {
  const { t } = useCopy();
  const [kind, setKind] = useState("numeric");
  return (
    <details>
      <summary>{t("Add a reading", "添加检测结果", "إضافة قراءة")}</summary>
      <form
        method="post"
        className="insight-form"
        autoComplete="off"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const fields = Object.fromEntries(
            [...new FormData(form)]
              .filter(([, v]) => v !== "")
              .map(([key, v]) => [
                key,
                key === "low" || key === "high" ? Number(v) : v,
              ]),
          );
          if (await action.submit("labs", fields)) {
            form.reset();
            setKind("numeric");
            form.closest("details")?.removeAttribute("open");
          }
        }}
      >
        <label>
          {t("Test", "检测项目", "الفحص")}
          <input name="name" required maxLength={120} />
        </label>
        <label>
          {t("Panel (optional)", "组合（选填）", "المجموعة (اختياري)")}
          <input name="panel" maxLength={120} />
        </label>
        <label>
          {t("Observed on", "检测日期", "تاريخ القياس")}
          <input name="date" type="date" required />
        </label>
        <label>
          {t("Result type", "结果类型", "نوع النتيجة")}
          <select
            name="kind"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="numeric">{t("Numeric", "数值", "رقمي")}</option>
            <option value="qualitative">
              {t("Qualitative", "定性", "وصفي")}
            </option>
          </select>
        </label>
        <label>
          {t("Result", "结果", "النتيجة")}
          <input
            key={kind}
            name="token"
            required
            type={kind === "numeric" ? "number" : "text"}
            step="any"
            maxLength={240}
          />
        </label>
        {kind === "numeric" && (
          <>
            <label>
              {t("Unit", "单位", "الوحدة")}
              <input name="unit" required maxLength={60} />
            </label>
            <label>
              {t("Lower limit", "下限", "الحد الأدنى")}
              <input type="number" step="any" name="low" />
            </label>
            <label>
              {t("Upper limit", "上限", "الحد الأعلى")}
              <input type="number" step="any" name="high" />
            </label>
          </>
        )}
        <button type="submit" disabled={action.busy}>
          {t("Save reading", "保存结果", "حفظ القراءة")}
        </button>
      </form>
    </details>
  );
}
