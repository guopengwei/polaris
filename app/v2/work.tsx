import type { WorkItem } from "~/lib/v2/work.server";
import { useCopy } from "./language";

export function WorkLink({ item, name }: { item: WorkItem; name: string }) {
  const { t } = useCopy();
  const [section, label] = {
    claim: ["circle", t("Review request", "查看请求", "مراجعة الطلب")],
    accepted: [
      "circle",
      t("View accepted task", "查看已认领任务", "عرض المهمة المقبولة"),
    ],
    inspect: ["records", t("Inspect source", "检查来源", "فحص المصدر")],
    attest: ["records", t("Review and reply", "审核并回复", "مراجعة ورد")],
    review: ["records", t("Check excerpt", "核对摘录", "تدقيق المقتطف")],
    recover: [
      "insights",
      t("Review free retry", "查看免费重试", "مراجعة إعادة المحاولة المجانية"),
    ],
  }[item.action];
  return (
    <article>
      <a href={`/cases/${item.caseId}/${section}#work-${item.target}`}>
        <span>
          <bdi>{item.patient}</bdi> · {label} ·{" "}
          <bdi>{item.target.slice(0, 8)}</bdi>
        </span>
      </a>
      <p>
        {item.action === "claim" ? (
          t("Unassigned", "待认领", "غير مسندة")
        ) : (
          <>
            {t("Assigned to", "负责人", "المسؤول")} <bdi>{name}</bdi>
          </>
        )}{" "}
        · {t("Shared", "共享于", "تمت المشاركة قبل")} {item.waitMinutes}{" "}
        {t("min ago", "分钟前", "دقيقة")}
      </p>
    </article>
  );
}

export function Pages({
  page,
  more,
  section,
}: {
  page: number;
  more: boolean;
  section: "team" | "work";
}) {
  const { t } = useCopy();
  if (page === 1 && !more) return null;
  const link = (n: number) => `/inbox?${section}=${n}#${section}`;
  const label =
    section === "team"
      ? t("Clinical follow-ups", "临床跟进", "المتابعات السريرية")
      : t("Shared work", "共享任务", "المهام المشتركة");
  return (
    <nav aria-label={label}>
      {page > 1 && (
        <a href={link(page - 1)}>{t("Previous", "上一页", "السابق")}</a>
      )}
      <span>
        {t("Page", "页码", "صفحة")} {page}
      </span>
      {more && <a href={link(page + 1)}>{t("Next", "下一页", "التالي")}</a>}
    </nav>
  );
}
