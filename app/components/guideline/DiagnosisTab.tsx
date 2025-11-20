import type { ComprehensiveDiagnosisSection } from "@workers/guideline/shared";
import { ActivityIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";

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
  return (
    <div className="max-w-full space-y-6 overflow-hidden py-4">
      {/* One-Line Summary */}
      <Card className="border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ActivityIcon className="size-5" />
            Diagnosis Summary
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
        <SectionCard title="TNM Staging Deep Dive">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Tumor */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">T - Tumor</h4>
              <div className="space-y-2 rounded-lg border bg-card p-4">
                <p className="overflow-wrap-anywhere break-words text-sm">
                  {diagnosis.tnmStaging.tumor.description}
                </p>
                <Separator />
                <div>
                  <p className="font-medium text-xs">Visual Implication:</p>
                  <p className="overflow-wrap-anywhere break-words text-muted-foreground text-sm">
                    {diagnosis.tnmStaging.tumor.visualImplication}
                  </p>
                </div>
              </div>
            </div>

            {/* Nodes */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">N - Lymph Nodes</h4>
              <div className="space-y-2 rounded-lg border bg-card p-4">
                <p className="overflow-wrap-anywhere break-words text-sm">
                  {diagnosis.tnmStaging.nodes.description}
                </p>
                <Separator />
                <div>
                  <p className="font-medium text-xs">Prognostic Implication:</p>
                  <p className="overflow-wrap-anywhere break-words text-muted-foreground text-sm">
                    {diagnosis.tnmStaging.nodes.prognosticImplication}
                  </p>
                </div>
              </div>
            </div>

            {/* Metastasis */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">M - Metastasis</h4>
              <div className="rounded-lg border bg-card p-4">
                <p className="overflow-wrap-anywhere break-words text-sm">
                  {diagnosis.tnmStaging.metastasis.description}
                </p>
              </div>
            </div>

            {/* Clinical Stage */}
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Clinical Stage Group</h4>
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
          <p className="font-semibold">TNM staging information not available</p>
          <p className="mt-1 text-muted-foreground">
            Staging details were not found in your medical records. Please
            discuss with your oncologist to obtain complete staging information.
          </p>
        </InfoCallout>
      )}

      {/* Molecular Profile */}
      <SectionCard title="Molecular & Biological Profile (The 'Fingerprint')">
        <BiomarkerTable markers={diagnosis.molecularProfile} />

        {diagnosis.molecularProfile.length > 0 && (
          <InfoCallout>
            <p className="mb-1 font-semibold">Understanding Biomarkers:</p>
            <ul className="space-y-1 text-muted-foreground">
              <li>
                <strong>Prognostic Markers:</strong> Indicate how aggressive the
                disease is
              </li>
              <li>
                <strong>Predictive Markers:</strong> Indicate which drugs will
                work best
              </li>
              <li>
                <strong>Both:</strong> Markers that have both prognostic and
                predictive value
              </li>
            </ul>
          </InfoCallout>
        )}
      </SectionCard>

      {/* Critical Data Gaps */}
      {diagnosis.criticalDataGaps.length > 0 && (
        <SectionCard title="Critical Data Gaps (Action Required)">
          <DataGapsAlert gaps={diagnosis.criticalDataGaps} />
          <InfoCallout>
            <p className="font-semibold">Next Steps:</p>
            <p className="mt-1">
              Request these tests immediately from your oncologist. These tests
              are required by NCCN guidelines for optimal treatment planning.
            </p>
          </InfoCallout>
        </SectionCard>
      )}
    </div>
  );
}
