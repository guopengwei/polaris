import type { SecondOpinionPayload } from "@workers/second-opinion/shared";
import { HeartPulseIcon } from "lucide-react";
import { InfoCallout, SectionCard } from "./utils";

export function CandidAssessmentTab({
  report,
}: {
  report: SecondOpinionPayload;
}) {
  return (
    <div className="space-y-6 py-4">
      <SectionCard
        title="Candid Assessment"
        icon={<HeartPulseIcon className="size-5 text-rose-600" />}
      >
        <InfoCallout>
          <p className="font-semibold">What This Section Provides:</p>
          <p className="mt-1">
            This is a direct, honest assessment of your situation as if you were
            a family member of the oncologist providing this second opinion. It
            synthesizes all findings into practical, straightforward guidance
            about strengths in your current approach and areas of concern.
          </p>
        </InfoCallout>

        <div className="rounded-lg border-rose-500 border-l-4 bg-rose-50 p-6 dark:bg-rose-950">
          <p className="whitespace-pre-wrap text-base leading-relaxed">
            {report.candidAssessment}
          </p>
        </div>
      </SectionCard>

      {/* Summary of Report Sections */}
      <SectionCard
        title="Quick Reference: Where to Focus"
        icon={<HeartPulseIcon className="size-5 text-blue-600" />}
      >
        <div className="space-y-4 text-sm">
          <div>
            <p className="mb-2 font-semibold">
              If you only have time to review one section:
            </p>
            <p className="text-muted-foreground">
              Start with the <strong>Critical Issues tab</strong> to identify
              any red flags or gaps that need immediate attention.
            </p>
          </div>

          <div>
            <p className="mb-2 font-semibold">
              If you're preparing for a doctor visit:
            </p>
            <p className="text-muted-foreground">
              Focus on the <strong>Action Plan tab</strong>, which contains
              prioritized questions and a copy-to-clipboard feature for easy
              preparation.
            </p>
          </div>

          <div>
            <p className="mb-2 font-semibold">
              If you want to explore treatment options:
            </p>
            <p className="text-muted-foreground">
              Review the <strong>Treatment Options tab</strong> for
              evidence-based alternatives, clinical trials, and emerging
              therapies relevant to your case.
            </p>
          </div>

          <div>
            <p className="mb-2 font-semibold">
              If you have concerns about the diagnosis:
            </p>
            <p className="text-muted-foreground">
              Check the <strong>Diagnosis Review tab</strong> for assessment of
              diagnostic certainty, differential diagnoses, and recommended
              additional tests.
            </p>
          </div>
        </div>
      </SectionCard>

      {/* Important Disclaimer */}
      <SectionCard
        title="Important Reminders"
        icon={<HeartPulseIcon className="size-5 text-amber-600" />}
      >
        <div className="space-y-3 text-sm">
          <div className="rounded-lg border-amber-500 border-l-4 bg-amber-50 p-4 dark:bg-amber-950">
            <p className="font-semibold text-amber-900 dark:text-amber-100">
              This is a second opinion, not a replacement for your care team
            </p>
            <p className="mt-2 text-amber-800 dark:text-amber-200">
              This analysis is based on available documentation and standard
              clinical guidelines. Your oncologist has additional context about
              your case (performance status, comorbidities, personal
              preferences, logistical factors) that influences treatment
              decisions. Use this report as a tool for discussion, not as
              definitive medical advice.
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-medium">Next Steps:</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>Share this report with your oncologist and care team</li>
              <li>
                Discuss any discrepancies between this assessment and your
                current plan
              </li>
              <li>
                Ask your doctor to address specific concerns or gaps identified
              </li>
              <li>
                If you remain uncertain, consider an in-person second opinion
                with another oncologist
              </li>
              <li>
                Remember: It's your right to understand your treatment and ask
                questions
              </li>
            </ul>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
