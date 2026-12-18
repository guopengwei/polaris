import {
  groupRecordRows,
  patientRowSources,
  type RowSource,
} from "~/lib/v2/record-timeline";
import { useCopy } from "./language";

type Props =
  | { records: Parameters<typeof patientRowSources>[0] }
  | { assignments: RowSource[] };

export function RecordTimeline(props: Props) {
  const { t } = useCopy();
  const patient = "records" in props;
  const groups = groupRecordRows(
    patient ? patientRowSources(props.records) : props.assignments,
  );
  if (!groups.length) return null;
  const labels = [
    t("Row date", "行内日期", "تاريخ الصف"),
    t("Value", "数值", "القيمة"),
    t("In the excerpt", "摘录标记", "في المقتطف"),
    t("Source report", "来源报告", "التقرير الأصلي"),
  ];
  return (
    <details className="record-timeline">
      <summary>
        {t(
          "Compare extracted values",
          "对比提取的数值",
          "مقارنة القيم المستخرجة",
        )}
      </summary>
      <p>
        {patient
          ? t(
              "Only rows from currently confirmed excerpts appear here.",
              "仅显示当前已确认摘录中的数据行。",
              "تظهر هنا فقط صفوف المقتطفات المؤكدة حاليًا.",
            )
          : t(
              "Only rows from excerpts currently shared with you appear here.",
              "仅显示当前与您共享的摘录中的数据行。",
              "تظهر هنا فقط صفوف المقتطفات المشارَكة معك حاليًا.",
            )}{" "}
        {t(
          "Rows are ordered by their own dates and grouped by exact name and unit. Check the original before using a value.",
          "按行内日期排序，名称和单位完全相同的数值归为一组。使用前请核对原件。",
          "الصفوف مرتبة حسب تاريخ كل صف ومجمعة حسب التطابق التام للاسم والوحدة. راجع الأصل قبل استخدام أي قيمة.",
        )}
      </p>
      {groups.map(({ key, name, unit, points }) => (
        <table key={key}>
          <caption>
            <bdi>{name}</bdi> · <bdi>{unit}</bdi>
          </caption>
          <thead>
            <tr>
              {labels.map((label) => (
                <th scope="col" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {points.map(({ row, source, reportDate, offset }) => (
              <tr key={`${source}-${row.start}`}>
                <th scope="row">
                  <time dateTime={row.date} dir="ltr">
                    {row.date}
                  </time>
                  {row.dateText !== row.date && (
                    <small>
                      <bdi>{row.dateText}</bdi>
                    </small>
                  )}
                </th>
                <td>
                  <bdi dir="ltr">
                    <strong>{row.value}</strong> <bdi>{unit}</bdi>
                  </bdi>
                </td>
                <td>
                  {row.uncertain
                    ? t("Uncertain", "不确定", "غير مؤكد")
                    : t("Reported", "已报告", "مذكور")}
                </td>
                <td>
                  <a href={`#${patient ? "decision-" : "work-"}${source}`}>
                    {t("Report", "报告", "تقرير")}{" "}
                    <bdi dir="ltr">{reportDate}</bdi>
                    <small>
                      {t("Characters", "字符位置", "الأحرف")}{" "}
                      <bdi dir="ltr">
                        {offset + row.start + 1}–{offset + row.end}
                      </bdi>
                    </small>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </details>
  );
}
