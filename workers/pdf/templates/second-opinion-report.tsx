import { View } from "@react-pdf/renderer";

import type { LoadedReportData } from "../types";
import { resolvePdfPresentation } from "../utils/localization";
import { ReportShell } from "./shared/report-shell";
import { RichText } from "./shared/rich-text";

type SecondOpinionReportTemplateProps = {
  data: LoadedReportData;
};

export function SecondOpinionReportTemplate({
  data,
}: SecondOpinionReportTemplateProps) {
  const presentation = resolvePdfPresentation(data);

  return (
    <ReportShell
      title={presentation.title}
      subtitle={presentation.subtitle}
      metadata={presentation.metadata}
      footerLabel={presentation.footerLabel}
      pageLabelTemplate={presentation.pageLabelTemplate}
      medicalDisclaimer={presentation.medicalDisclaimer}
    >
      <View>
        <RichText markdown={data.markdown} />
      </View>
    </ReportShell>
  );
}
