import { View } from "@react-pdf/renderer";

import type { LoadedReportData } from "../types";
import { ReportShell } from "./shared/report-shell";
import { RichText } from "./shared/rich-text";

type GuidelineReportTemplateProps = {
  data: LoadedReportData;
};

export function GuidelineReportTemplate({
  data,
}: GuidelineReportTemplateProps) {
  return (
    <ReportShell
      title="Guideline Analysis Report"
      subtitle="Clinical guideline alignment summary"
      metadata={[
        { label: "Report ID", value: data.reportId },
        { label: "Language", value: data.language },
      ]}
    >
      <View>
        <RichText markdown={data.markdown} />
      </View>
    </ReportShell>
  );
}
