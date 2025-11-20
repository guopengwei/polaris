import type { SecondOpinionPayload } from "@workers/second-opinion/shared";
import {
  CheckCircle2Icon,
  FlaskConicalIcon,
  PillIcon,
  SparklesIcon,
} from "lucide-react";
import { Streamdown } from "streamdown";
import { Badge } from "~/components/ui/badge";
import {
  ClinicalTrialCard,
  InfoCallout,
  SectionCard,
  TreatmentOptionCard,
} from "./utils";

export function TreatmentOptionsTab({
  report,
}: {
  report: SecondOpinionPayload;
}) {
  return (
    <div className="max-w-full space-y-6 overflow-hidden py-4">
      {/* Current Approach Assessment */}
      <SectionCard
        title="Current Treatment Approach Assessment"
        icon={<CheckCircle2Icon className="size-5 text-emerald-600" />}
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 break-words font-medium text-sm">Assessment:</p>
            <div className="[&>*]:overflow-wrap-anywhere break-words text-muted-foreground text-sm leading-relaxed [&>*]:break-words">
              <Streamdown>
                {report.treatmentReview.currentApproachAssessment}
              </Streamdown>
            </div>
          </div>

          <div>
            <p className="mb-2 break-words font-medium text-sm">
              Alignment with Standards:
            </p>
            <div className="[&>*]:overflow-wrap-anywhere break-words text-muted-foreground text-sm leading-relaxed [&>*]:break-words">
              <Streamdown>
                {report.treatmentReview.alignmentWithStandards}
              </Streamdown>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Alternative Treatment Options */}
      {report.treatmentReview.alternativeOptions.length > 0 && (
        <SectionCard
          title="Alternative Treatment Options"
          icon={<PillIcon className="size-5 text-blue-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              Understanding Treatment Alternatives:
            </p>
            <p className="mt-1 break-words">
              These are evidence-based treatment options worth considering based
              on your specific case. Each includes the evidence level (strength
              of supporting data) and NCCN category where applicable. Discuss
              these alternatives with your oncologist to understand which might
              be appropriate for you.
            </p>
          </InfoCallout>

          <div className="grid max-w-full gap-4 overflow-hidden md:grid-cols-1 lg:grid-cols-2">
            {report.treatmentReview.alternativeOptions.map((option, idx) => (
              <TreatmentOptionCard
                key={`${option.name}-${option.confidence}-${idx}`}
                treatment={option}
              />
            ))}
          </div>
        </SectionCard>
      )}

      {/* Clinical Trial Matching */}
      {report.treatmentReview.clinicalTrialMatching.length > 0 && (
        <SectionCard
          title="Clinical Trial Opportunities"
          icon={<FlaskConicalIcon className="size-5 text-indigo-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              How to Find Relevant Trials:
            </p>
            <p className="mt-1 break-words">
              Use the provided keywords to search{" "}
              <a
                href="https://clinicaltrials.gov"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline"
              >
                ClinicalTrials.gov
              </a>{" "}
              or discuss with your oncologist about trials that match your
              biomarker profile. Clinical trials can provide access to
              cutting-edge treatments not yet widely available.
            </p>
          </InfoCallout>

          <div className="grid max-w-full gap-4 overflow-hidden md:grid-cols-1 lg:grid-cols-2">
            {report.treatmentReview.clinicalTrialMatching.map((trial, idx) => (
              <ClinicalTrialCard
                key={`${trial.indication}-${idx}`}
                trial={trial}
              />
            ))}
          </div>
        </SectionCard>
      )}

      {/* Emerging Therapies */}
      {report.treatmentReview.emergingTherapies.length > 0 && (
        <SectionCard
          title="Emerging Therapies"
          icon={<SparklesIcon className="size-5 text-purple-600" />}
        >
          <InfoCallout>
            <p className="break-words font-semibold">
              About Emerging Therapies:
            </p>
            <p className="mt-1 break-words">
              These are novel treatments currently in development that show
              promise for your condition. While not yet standard of care, they
              may become available through clinical trials or compassionate use
              programs. Discuss with your oncologist whether these might be
              relevant to your situation.
            </p>
          </InfoCallout>

          <div className="space-y-4">
            {report.treatmentReview.emergingTherapies.map((therapy, idx) => (
              <div
                key={`${therapy.therapy}-${therapy.status}-${idx}`}
                className="space-y-2 rounded-lg border bg-card p-4"
              >
                <div className="flex items-center gap-2">
                  <h4 className="break-words font-semibold">
                    {therapy.therapy}
                  </h4>
                  <Badge variant="outline">{therapy.status}</Badge>
                </div>
                <p className="break-words text-muted-foreground text-sm">
                  {therapy.relevance}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* When No Alternatives Found */}
      {report.treatmentReview.alternativeOptions.length === 0 &&
        report.treatmentReview.clinicalTrialMatching.length === 0 &&
        report.treatmentReview.emergingTherapies.length === 0 && (
          <SectionCard
            title="Treatment Assessment Summary"
            icon={<CheckCircle2Icon className="size-5 text-green-600" />}
          >
            <div className="rounded-lg border-green-500 border-l-4 bg-green-50 p-4 dark:bg-green-950">
              <p className="break-words font-semibold text-green-900 text-sm dark:text-green-100">
                ✓ Current Approach Appears Optimal
              </p>
              <p className="mt-2 break-words text-green-800 text-sm dark:text-green-200">
                Based on current evidence and your specific case, no significant
                alternative treatment options or clinical trial opportunities
                were identified that would clearly improve upon the current
                approach. This suggests the treatment plan is well-aligned with
                best practices.
              </p>
            </div>
          </SectionCard>
        )}
    </div>
  );
}
