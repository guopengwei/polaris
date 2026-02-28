import { View } from "@react-pdf/renderer";

import type { LoadedReportData } from "../types";
import { ReportShell } from "./shared/report-shell";
import { RichText } from "./shared/rich-text";

type DeepSearchReportTemplateProps = {
  data: LoadedReportData;
};

export function DeepSearchReportTemplate({
  data,
}: DeepSearchReportTemplateProps) {
  return (
    <ReportShell
      title="Deep Search Report"
      subtitle="Evidence synthesis and cited findings"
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
