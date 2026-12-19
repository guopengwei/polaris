import {
  BookOpen,
  CalendarDays,
  Files,
  FlaskConical,
  History,
  House,
  type LucideIcon,
  UsersRound,
} from "lucide-react";
import { useCopy } from "./language";

type Tab = [string, string, LucideIcon];
export function useCaseTabs(active: boolean) {
  const { t } = useCopy();
  const tabs: Tab[] = [
    ["", t("Today", "今天", "اليوم"), House],
    ["plan", t("Care Plan", "照护计划", "خطة الرعاية"), CalendarDays],
  ];
  if (active)
    tabs.push(
      ["timeline", t("Timeline", "时间线", "التسلسل الزمني"), History],
      ["labs", t("Labs", "化验", "التحاليل"), FlaskConical],
    );
  tabs.push(
    ["circle", t("Circle", "亲友圈", "الدائرة"), UsersRound],
    ["records", t("Records", "病历", "السجلات"), Files],
    ["insights", t("Insights", "解读", "الرؤى"), BookOpen],
  );
  return tabs;
}
export function CaseTabs({
  tabs,
  root,
  current,
}: {
  tabs: Tab[];
  root: string;
  current: string;
}) {
  return (
    <nav className="case-nav">
      {tabs.map(([path, label, Icon]) => (
        <a
          key={path}
          href={root + (path ? `/${path}` : "")}
          aria-current={current === path ? "page" : undefined}
        >
          <Icon aria-hidden />
          {label}
        </a>
      ))}
    </nav>
  );
}
