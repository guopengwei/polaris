import { DeferredRecentActivity as RecentActivity } from "~/components/patient/deferred-recent-activity";
import { useTranslations } from "~/lib/i18n/context";
import type { PatientAuditEntry } from "~/lib/services/patient-audit.server";

export function CaregiverActivityLog({
  entries,
  resourceTypes,
}: {
  entries: PatientAuditEntry[];
  resourceTypes: string[];
}) {
  const translations = useTranslations();
  const t = translations.dashboard.caregivers;

  if (entries.length === 0) {
    return null;
  }

  return (
    <RecentActivity
      entries={entries}
      resourceTypes={resourceTypes}
      title={t.activity.title}
      emptyMessage={t.activity.emptyMessage}
      initialLimit={5}
    />
  );
}
