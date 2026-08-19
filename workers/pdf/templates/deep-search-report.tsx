import { View } from "@react-pdf/renderer";
import { normalizeDeepSearchReportMarkdown } from "~/lib/markdown/deep-search-report";

import type { LoadedReportData } from "../types";
import { resolvePdfPresentation } from "../utils/localization";
import { ReportShell } from "./shared/report-shell";
import { RichText } from "./shared/rich-text";

type DeepSearchReportTemplateProps = {
  data: LoadedReportData;
};

export function DeepSearchReportTemplate({
  data,
}: DeepSearchReportTemplateProps) {
  const presentation = resolvePdfPresentation(data);

  return (
    <ReportShell
      title={presentation.title}
      subtitle={presentation.subtitle}
      metadata={presentation.metadata}
      footerLabel={presentation.footerLabel}
      pageLabelTemplate={presentation.pageLabelTemplate}
      medicalDisclaimer={presentation.medicalDisclaimer}
      presentation="research"
    >
      <View>
        <RichText
          markdown={normalizeDeepSearchReportMarkdown(data.markdown)}
          variant="research"
        />
      </View>
    </ReportShell>
  );
}
