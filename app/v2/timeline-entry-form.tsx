import { eventTypes } from "~/lib/v2/insight-types";
import type { Action } from "./insight-actions";
import { useCopy } from "./language";
export function useEventLabels() {
  const { t } = useCopy();
  return {
    milestone: t("Milestone", "里程碑", "محطة"),
    diagnosis: t("Diagnosis", "诊断", "تشخيص"),
    surgery: t("Surgery", "手术", "جراحة"),
    treatment: t("Treatment", "治疗", "علاج"),
    imaging: t("Imaging", "影像", "تصوير"),
    pathology: t("Pathology", "病理", "علم الأمراض"),
    consultation: t("Consultation", "就诊", "استشارة"),
    lab: t("Lab or biomarker", "化验或标志物", "فحص أو مؤشر"),
    record: t("Record", "病历", "سجل"),
    medication: t("Medication", "用药", "دواء"),
  };
}
export function TimelineEntryForm({ action }: { action: Action }) {
  const { t } = useCopy();
  const labels = useEventLabels();
  return (
    <details>
      <summary>{t("Add a milestone", "添加里程碑", "إضافة محطة")}</summary>
      <form
        method="post"
        className="insight-form"
        autoComplete="off"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (
            await action.submit(
              "timeline",
              Object.fromEntries(new FormData(form)),
            )
          ) {
            form.reset();
            form.closest("details")?.removeAttribute("open");
          }
        }}
      >
        <label>
          {t("Date", "日期", "التاريخ")}
          <input name="date" required type="date" />
        </label>
        <label>
          {t("Type", "类型", "النوع")}
          <select name="type">
            {eventTypes.map((type) => (
              <option key={type} value={type}>
                {labels[type]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("Title", "标题", "العنوان")}
          <input name="title" required maxLength={180} />
        </label>
        <label>
          {t("Notes", "备注", "ملاحظات")}
          <textarea name="description" maxLength={1200} />
        </label>
        <button type="submit" disabled={action.busy}>
          {t("Save milestone", "保存里程碑", "حفظ المحطة")}
        </button>
      </form>
    </details>
  );
}
