import { HisExportCard } from "~/components/explore/his-export-card";
import { PatientEducationCard } from "~/components/explore/patient-education-card";
import type { HisExportResult } from "~/lib/services/pro-reports.server";

type ProfessionalReportJob = {
  id: string;
  status: string;
  lastError: string | null;
  pdfKey?: string | null;
};

export function ProfessionalToolsPanel({
  latestGuideline,
  hisExportJob,
  hisExportResult,
  patientEducationJob,
  patientEducationResult,
}: {
  latestGuideline: {
    id: string;
    completedAt: string | Date | null;
  } | null;
  hisExportJob: ProfessionalReportJob | null;
  hisExportResult: HisExportResult | null;
  patientEducationJob: ProfessionalReportJob | null;
  patientEducationResult: string | null;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <HisExportCard
        latestGuideline={latestGuideline}
        job={hisExportJob}
        result={hisExportResult}
      />
      <PatientEducationCard
        job={patientEducationJob}
        result={patientEducationResult}
      />
    </div>
  );
}
