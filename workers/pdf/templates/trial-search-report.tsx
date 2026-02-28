import { View } from "@react-pdf/renderer";

import type { LoadedReportData } from "../types";
import { ReportShell } from "./shared/report-shell";
import { RichText } from "./shared/rich-text";

type TrialSearchReportTemplateProps = {
  data: LoadedReportData;
};

export function TrialSearchReportTemplate({
  data,
}: TrialSearchReportTemplateProps) {
  return (
    <ReportShell
      title="Trial Matching Report"
      subtitle="Candidate treatment trial opportunities"
      metadata={[
        { label: "Report ID", value: data.reportId },
        {
          label: "Matches",
          value:
            typeof data.matchCount === "number" ? String(data.matchCount) : "0",
        },
      ]}
    >
      <View>
        <RichText markdown={data.markdown} />
      </View>
    </ReportShell>
  );
}
