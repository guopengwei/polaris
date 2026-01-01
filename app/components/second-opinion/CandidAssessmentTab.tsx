import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { HeartPulseIcon } from "lucide-react";
import { Markdown } from "~/components/ui/markdown";
import { useAuthUser } from "~/hooks/use-auth-user";
import { isCaregiverRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { InfoCallout, SectionCard } from "./utils";

export function CandidAssessmentTab({
  report,
}: {
  report: SecondOpinionPayload;
}) {
  const { user } = useAuthUser();
  const translations = useTranslations();
  const t = translations.dashboard.secondOpinionPage.report.candidAssessment;
  const tabs = translations.dashboard.secondOpinionPage.tabs;
  const canViewCandid = isCaregiverRole(user.role) || user.role === "admin";

  if (!canViewCandid) {
    return null;
  }

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      <SectionCard
        title={t.title}
        icon={<HeartPulseIcon className="size-5 text-rose-600" />}
      >
        <InfoCallout>
          <p className="break-words font-semibold">{t.calloutTitle}</p>
          <p className="mt-1 break-words">{t.calloutDescription}</p>
        </InfoCallout>

        <div className="rounded-lg border-rose-500 border-l-4 bg-rose-50 p-6 dark:bg-rose-950">
          <Markdown className="text-base leading-relaxed">
            {report.candidAssessment}
          </Markdown>
        </div>
      </SectionCard>

      {/* Summary of Report Sections */}
      <SectionCard
        title={t.quickReference.title}
        icon={<HeartPulseIcon className="size-5 text-blue-600" />}
      >
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 break-words font-semibold">
              {t.quickReference.items.onlyOne.title}
            </p>
            <p className="break-words text-muted-foreground">
              {t.quickReference.items.onlyOne.prefix}{" "}
              <strong>{tabs.critical}</strong>{" "}
              {t.quickReference.items.onlyOne.suffix}
            </p>
          </div>

          <div>
            <p className="mb-2 break-words font-semibold">
              {t.quickReference.items.doctorVisit.title}
            </p>
            <p className="break-words text-muted-foreground">
              {t.quickReference.items.doctorVisit.prefix}{" "}
              <strong>{tabs.actions}</strong>{" "}
              {t.quickReference.items.doctorVisit.suffix}
            </p>
          </div>

          <div>
            <p className="mb-2 break-words font-semibold">
              {t.quickReference.items.treatmentOptions.title}
            </p>
            <p className="break-words text-muted-foreground">
              {t.quickReference.items.treatmentOptions.prefix}{" "}
              <strong>{tabs.treatment}</strong>{" "}
              {t.quickReference.items.treatmentOptions.suffix}
            </p>
          </div>

          <div>
            <p className="mb-2 break-words font-semibold">
              {t.quickReference.items.diagnosisConcerns.title}
            </p>
            <p className="break-words text-muted-foreground">
              {t.quickReference.items.diagnosisConcerns.prefix}{" "}
              <strong>{tabs.diagnosis}</strong>{" "}
              {t.quickReference.items.diagnosisConcerns.suffix}
            </p>
          </div>
        </div>
      </SectionCard>

      {/* Important Disclaimer */}
      <SectionCard
        title={t.reminders.title}
        icon={<HeartPulseIcon className="size-5 text-amber-600" />}
      >
        <div className="space-y-3 text-sm">
          <div className="rounded-lg border-amber-500 border-l-4 bg-amber-50 p-4 dark:bg-amber-950">
            <p className="break-words font-semibold text-amber-900 dark:text-amber-100">
              {t.reminders.disclaimerTitle}
            </p>
            <p className="mt-2 break-words text-amber-800 dark:text-amber-200">
              {t.reminders.disclaimerDescription}
            </p>
          </div>

          <div className="space-y-2">
            <p className="break-words font-medium">{t.reminders.nextSteps}</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li className="break-words">{t.reminders.items.share}</li>
              <li className="break-words">{t.reminders.items.discuss}</li>
              <li className="break-words">{t.reminders.items.ask}</li>
              <li className="break-words">{t.reminders.items.consider}</li>
              <li className="break-words">{t.reminders.items.remember}</li>
            </ul>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
