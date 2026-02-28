import { View } from "@react-pdf/renderer";

import type { LoadedReportData } from "../types";
import { ReportShell } from "./shared/report-shell";
import { RichText } from "./shared/rich-text";

type SecondOpinionReportTemplateProps = {
  data: LoadedReportData;
};

export function SecondOpinionReportTemplate({
  data,
}: SecondOpinionReportTemplateProps) {
  return (
    <ReportShell
      title="Second Opinion Report"
      subtitle="Independent review and action plan"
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
