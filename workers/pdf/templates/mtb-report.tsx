import { View } from "@react-pdf/renderer";

import type { LoadedReportData } from "../types";
import { ReportShell } from "./shared/report-shell";
import { RichText } from "./shared/rich-text";

type MtbReportTemplateProps = {
  data: LoadedReportData;
};

export function MtbReportTemplate({ data }: MtbReportTemplateProps) {
  return (
    <ReportShell
      title="Molecular Tumor Board Report"
      subtitle="Case synthesis and recommendations"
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
