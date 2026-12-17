import { useEffect } from "react";
import { useRevalidator } from "react-router";
import { HisExportCard } from "~/components/explore/his-export-card";
import { PatientEducationCard } from "~/components/explore/patient-education-card";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import type { ProfessionalReportArtifact } from "~/lib/services/pro-report-provenance.server";
import type { HisExportResult } from "~/lib/services/pro-reports.server";

type ProfessionalReportJob = {
  id: string;
  status: string;
  lastError: string | null;
  artifact?: ProfessionalReportArtifact | null;
  pdfKey?: string | null;
};

export function ProfessionalToolsPanel({
  patientScope,
  latestGuideline,
  hisExportJob,
  hisExportResult,
  patientEducationJob,
  patientEducationResult,
}: {
  patientScope?: string;
  latestGuideline: {
    id: string;
    completedAt: string | Date | null;
  } | null;
  hisExportJob: ProfessionalReportJob | null;
  hisExportResult: HisExportResult | null;
  patientEducationJob: ProfessionalReportJob | null;
  patientEducationResult: string | null;
}) {
  const revalidator = useRevalidator();
  const active =
    isActiveOrPendingLlmJobStatus(hisExportJob?.status) ||
    isActiveOrPendingLlmJobStatus(patientEducationJob?.status);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      if (revalidator.state === "idle") void revalidator.revalidate();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [active, revalidator.state, revalidator.revalidate]);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <HisExportCard
        key={patientScope}
        latestGuideline={latestGuideline}
        job={hisExportJob}
        result={hisExportResult}
      />
      <PatientEducationCard
        key={patientScope}
        job={patientEducationJob}
        result={patientEducationResult}
      />
    </div>
  );
}
