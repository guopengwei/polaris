import { ActivityIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { Separator } from "~/components/ui/separator";
import type { ComprehensiveDiagnosisSection } from "~/lib/guideline/contract";
import { useTranslations } from "~/lib/i18n/context";

import {
  BiomarkerTable,
  DataGapsAlert,
  InfoCallout,
  SectionCard,
} from "./utils";

export function DiagnosisTab({
  diagnosis,
}: {
  diagnosis: ComprehensiveDiagnosisSection;
}) {
  const t = useTranslations().dashboard.guidelines.components.diagnosis;

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* One-Line Summary */}
      <Card className="border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ActivityIcon className="size-5" />
            {t.summary.title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Markdown className="[&>*]:overflow-wrap-anywhere text-base leading-relaxed">
            {diagnosis.oneLineSummary}
          </Markdown>
        </CardContent>
      </Card>

      {/* TNM Staging */}
      {diagnosis.tnmStaging ? (
        <SectionCard title={t.tnm.title}>
          <div className="grid gap-6 md:grid-cols-2">
            {/* Tumor */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">{t.tnm.tumor}</h4>
              <div className="space-y-2 rounded-lg border bg-card p-4">
                <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2">
                  {diagnosis.tnmStaging.tumor.description}
                </Markdown>
                <Separator />
                <div>
                  <p className="font-medium text-xs">
                    {t.tnm.visualImplication}
                  </p>
                  <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
                    {diagnosis.tnmStaging.tumor.visualImplication}
                  </Markdown>
                </div>
              </div>
            </div>

            {/* Nodes */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">{t.tnm.nodes}</h4>
              <div className="space-y-2 rounded-lg border bg-card p-4">
                <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2">
                  {diagnosis.tnmStaging.nodes.description}
                </Markdown>
                <Separator />
                <div>
                  <p className="font-medium text-xs">
                    {t.tnm.prognosticImplication}
                  </p>
                  <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
                    {diagnosis.tnmStaging.nodes.prognosticImplication}
                  </Markdown>
                </div>
              </div>
            </div>

            {/* Metastasis */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">{t.tnm.metastasis}</h4>
              <div className="rounded-lg border bg-card p-4">
                <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2">
                  {diagnosis.tnmStaging.metastasis.description}
                </Markdown>
              </div>
            </div>

            {/* Clinical Stage */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">{t.tnm.clinicalStage}</h4>
              <div className="space-y-2 rounded-lg border bg-card p-4">
                <p className="overflow-wrap-anywhere break-words font-bold text-2xl">
                  {diagnosis.tnmStaging.clinicalStage}
                </p>
                <Separator />
                <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2 text-muted-foreground">
                  {diagnosis.tnmStaging.stageExplanation}
                </Markdown>
              </div>
            </div>
          </div>
        </SectionCard>
      ) : (
        <InfoCallout>
          <p className="font-semibold">{t.tnm.notAvailable}</p>
          <p className="mt-1 text-muted-foreground">{t.tnm.notAvailableDesc}</p>
        </InfoCallout>
      )}

      {/* Molecular Profile */}
      <SectionCard title={t.molecular.title}>
        <BiomarkerTable markers={diagnosis.molecularProfile} />

        {diagnosis.molecularProfile.length > 0 && (
          <InfoCallout>
            <p className="mb-1 font-semibold">{t.molecular.understanding}</p>
            <ul className="space-y-1 text-muted-foreground">
              <li>
                <strong>{t.molecular.prognosticLabel}</strong>{" "}
                {t.molecular.prognosticDesc}
              </li>
              <li>
                <strong>{t.molecular.predictiveLabel}</strong>{" "}
                {t.molecular.predictiveDesc}
              </li>
              <li>
                <strong>{t.molecular.bothLabel}</strong> {t.molecular.bothDesc}
              </li>
            </ul>
          </InfoCallout>
        )}
      </SectionCard>

      {/* Critical Data Gaps */}
      {diagnosis.criticalDataGaps.length > 0 && (
        <SectionCard title={t.gaps.title}>
          <DataGapsAlert gaps={diagnosis.criticalDataGaps} />
          <InfoCallout>
            <p className="font-semibold">{t.gaps.nextSteps}</p>
            <p className="mt-1">{t.gaps.requestTests}</p>
          </InfoCallout>
        </SectionCard>
      )}
    </div>
  );
}
