import { useI18n } from "./context";

const en = {
  guide: "Open guided review",
  exclude: "Exclude clinical review",
  excludeEffect:
    "This excludes the review and its linked refresh item from current results. It does not resolve the underlying clinical question.",
  backfill: "Start historical report backfill",
  scope:
    "Scan prior reports across all patients. Each new run creates a tracking cohort and may add clinical reviews.",
  reason: "Reason",
  stale:
    "The record changed or the request could not be verified. Refresh and review the current state before retrying.",
  retry: "Refresh status",
  earlier: "Earlier output",
  replaced: "The report changed. Review the new version before sharing.",
  failed: "This request failed. No new result was confirmed.",
  billing: "The request could not start. Check the available credits.",
  history: "Previous submission",
  openConversation: "Open conversation",
  taskConflict:
    "This task’s status disagrees with its board lane. Confirm its completion or move it to the correct lane. Reminders are paused until then.",
  taskReview:
    "Some tasks have conflicting completion records. Review their status before relying on the task count.",
  auditExportLimit:
    "The export exceeds 10,000 entries. Narrow the filters and try again.",
  dashboardClear:
    "No outstanding items in this summary. Check your timeline for updates.",
};
const zh: typeof en = {
  guide: "进入引导式复核",
  exclude: "排除临床复核",
  excludeEffect:
    "此操作将排除此复核及其关联的更新项，相关结果不再作为当前结果。临床问题仍未解决。",
  backfill: "启动历史报告回填",
  scope:
    "扫描所有患者的历史报告。每次新运行都会创建一个追踪批次，并可能新增临床复核任务。",
  reason: "操作原因",
  stale:
    "记录已更改，或无法确认请求结果。请先刷新并核对当前状态，再决定是否重试。",
  retry: "刷新状态",
  earlier: "此前生成的内容",
  replaced: "报告已变更，请核对新版本后再分享。",
  failed: "请求失败，未确认生成新结果。",
  billing: "无法启动请求，请检查可用额度。",
  history: "上次提交",
  openConversation: "打开对话",
  taskConflict:
    "此任务的完成状态与看板栏不一致。请确认完成状态或将它移到正确的栏。确认前暂停提醒。",
  taskReview: "部分任务的完成记录不一致。请核对任务状态后再参考任务统计。",
  auditExportLimit: "导出超过 10,000 条记录。请缩小筛选范围后重试。",
  dashboardClear: "此摘要没有待处理事项。请查看时间线了解更新。",
};
const traditional: typeof en = {
  guide: "進入引導式複核",
  exclude: "排除臨床複核",
  excludeEffect:
    "此操作將排除此複核及其關聯的更新項，相關結果不再作為目前結果。臨床問題仍未解決。",
  backfill: "啟動歷史報告回填",
  scope:
    "掃描所有患者的歷史報告。每次新執行都會建立一個追蹤批次，並可能新增臨床複核任務。",
  reason: "操作原因",
  stale:
    "記錄已變更，或無法確認請求結果。請先重新整理並核對目前狀態，再決定是否重試。",
  retry: "更新狀態",
  earlier: "先前產生的內容",
  replaced: "報告已變更，請核對新版本後再分享。",
  failed: "請求失敗，未確認產生新結果。",
  billing: "無法啟動請求，請檢查可用額度。",
  history: "上次提交",
  openConversation: "開啟對話",
  taskConflict:
    "此任務的完成狀態與看板欄不一致。請確認完成狀態或將它移到正確的欄。確認前暫停提醒。",
  taskReview: "部分任務的完成記錄不一致。請核對任務狀態後再參考任務統計。",
  auditExportLimit: "匯出超過 10,000 筆記錄。請縮小篩選範圍後重試。",
  dashboardClear: "此摘要沒有待處理事項。請查看時間軸瞭解更新。",
};
export function useWorkflowControlsCopy() {
  const { language } = useI18n();
  return language === "zh" ? zh : language === "zh-Hant" ? traditional : en;
}
