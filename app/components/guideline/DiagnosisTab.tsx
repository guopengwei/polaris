import type { ComprehensiveDiagnosisSection } from "@workers/guideline/types";
import { ActivityIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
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
            {t?.summary?.title ?? "Diagnosis Summary"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="overflow-wrap-anywhere break-words font-medium text-lg leading-relaxed">
            {diagnosis.oneLineSummary}
          </p>
        </CardContent>
      </Card>

      {/* TNM Staging */}
      {diagnosis.tnmStaging ? (
        <SectionCard title={t?.tnm?.title ?? "TNM Staging Deep Dive"}>
          <div className="grid gap-6 md:grid-cols-2">
            {/* Tumor */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">
                {t?.tnm?.tumor ?? "T - Tumor"}
              </h4>
              <div className="space-y-2 rounded-lg border bg-card p-4">
                <p className="overflow-wrap-anywhere break-words text-sm">
                  {diagnosis.tnmStaging.tumor.description}
                </p>
                <Separator />
                <div>
                  <p className="font-medium text-xs">
                    {t?.tnm?.visualImplication ?? "Visual Implication:"}
                  </p>
                  <p className="overflow-wrap-anywhere break-words text-muted-foreground text-sm">
                    {diagnosis.tnmStaging.tumor.visualImplication}
                  </p>
                </div>
              </div>
            </div>

            {/* Nodes */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">
                {t?.tnm?.nodes ?? "N - Lymph Nodes"}
              </h4>
              <div className="space-y-2 rounded-lg border bg-card p-4">
                <p className="overflow-wrap-anywhere break-words text-sm">
                  {diagnosis.tnmStaging.nodes.description}
                </p>
                <Separator />
                <div>
                  <p className="font-medium text-xs">
                    {t?.tnm?.prognosticImplication ?? "Prognostic Implication:"}
                  </p>
                  <p className="overflow-wrap-anywhere break-words text-muted-foreground text-sm">
                    {diagnosis.tnmStaging.nodes.prognosticImplication}
                  </p>
                </div>
              </div>
            </div>

            {/* Metastasis */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">
                {t?.tnm?.metastasis ?? "M - Metastasis"}
              </h4>
              <div className="rounded-lg border bg-card p-4">
                <p className="overflow-wrap-anywhere break-words text-sm">
                  {diagnosis.tnmStaging.metastasis.description}
                </p>
              </div>
            </div>

            {/* Clinical Stage */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">
                {t?.tnm?.clinicalStage ?? "Clinical Stage Group"}
              </h4>
              <div className="space-y-2 rounded-lg border bg-card p-4">
                <p className="overflow-wrap-anywhere break-words font-bold text-2xl">
                  {diagnosis.tnmStaging.clinicalStage}
                </p>
                <Separator />
                <p className="overflow-wrap-anywhere break-words text-muted-foreground text-sm">
                  {diagnosis.tnmStaging.stageExplanation}
                </p>
              </div>
            </div>
          </div>
        </SectionCard>
      ) : (
        <InfoCallout>
          <p className="font-semibold">
            {t?.tnm?.notAvailable ?? "TNM staging information not available"}
          </p>
          <p className="mt-1 text-muted-foreground">
            {t?.tnm?.notAvailableDesc ??
              "Staging details were not found in your medical records. Please discuss with your oncologist to obtain complete staging information."}
          </p>
        </InfoCallout>
      )}

      {/* Molecular Profile */}
      <SectionCard
        title={
          t?.molecular?.title ??
          "Molecular & Biological Profile (The 'Fingerprint')"
        }
      >
        <BiomarkerTable markers={diagnosis.molecularProfile} />

        {diagnosis.molecularProfile.length > 0 && (
          <InfoCallout>
            <p className="mb-1 font-semibold">
              {t?.molecular?.understanding ?? "Understanding Biomarkers:"}
            </p>
            <ul className="space-y-1 text-muted-foreground">
              <li>
                <strong>
                  {t?.molecular?.prognosticLabel ?? "Prognostic Markers:"}
                </strong>{" "}
                {t?.molecular?.prognosticDesc ??
                  "Indicate how aggressive the disease is"}
              </li>
              <li>
                <strong>
                  {t?.molecular?.predictiveLabel ?? "Predictive Markers:"}
                </strong>{" "}
                {t?.molecular?.predictiveDesc ??
                  "Indicate which drugs will work best"}
              </li>
              <li>
                <strong>{t?.molecular?.bothLabel ?? "Both:"}</strong>{" "}
                {t?.molecular?.bothDesc ??
                  "Markers that have both prognostic and predictive value"}
              </li>
            </ul>
          </InfoCallout>
        )}
      </SectionCard>

      {/* Critical Data Gaps */}
      {diagnosis.criticalDataGaps.length > 0 && (
        <SectionCard
          title={t?.gaps?.title ?? "Critical Data Gaps (Action Required)"}
        >
          <DataGapsAlert gaps={diagnosis.criticalDataGaps} />
          <InfoCallout>
            <p className="font-semibold">
              {t?.gaps?.nextSteps ?? "Next Steps:"}
            </p>
            <p className="mt-1">
              {t?.gaps?.requestTests ??
                "Request these tests immediately from your oncologist. These tests are required by NCCN guidelines for optimal treatment planning."}
            </p>
          </InfoCallout>
        </SectionCard>
      )}
    </div>
  );
}
