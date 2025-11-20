import type { ToxicitySection } from "@workers/guideline/shared";
import { AlertTriangleIcon, ShieldCheckIcon } from "lucide-react";

import {
  InfoCallout,
  PrehabChecklist,
  SectionCard,
  SideEffectMatrix,
} from "./utils";

export function ToxicityTab({ toxicity }: { toxicity: ToxicitySection }) {
  return (
    <div className="max-w-full space-y-6 overflow-hidden py-4">
      {/* Side Effect Matrix */}
      <SectionCard
        title="Personalized Side Effect Matrix"
        icon={<AlertTriangleIcon className="size-5 text-amber-600" />}
      >
        <InfoCallout>
          <p className="break-words font-semibold">
            Understanding Side Effects:
          </p>
          <ul className="mt-1 space-y-1 text-muted-foreground">
            <li className="break-words">
              <strong>Acute/Immediate:</strong> Side effects that occur during
              or shortly after treatment (e.g., nausea, infusion reactions)
            </li>
            <li className="break-words">
              <strong>Cumulative:</strong> Side effects that worsen or
              accumulate over time with repeated doses (e.g., neuropathy,
              fatigue, anemia)
            </li>
            <li className="break-words">
              <strong>Long-term/Latent:</strong> Side effects that may appear
              months or years after treatment (e.g., cardiac toxicity, secondary
              malignancy)
            </li>
          </ul>
        </InfoCallout>

        <SideEffectMatrix profiles={toxicity.sideEffectMatrix} />

        {toxicity.sideEffectMatrix.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950">
            <p className="break-words font-semibold text-sm">Important Note:</p>
            <p className="mt-1 break-words text-muted-foreground text-sm">
              These side effects are mapped to the specific drugs in your
              proposed treatment plan. Not all patients experience all side
              effects. Your medical team will monitor you closely and provide
              supportive care to manage any side effects that occur.
            </p>
          </div>
        )}
      </SectionCard>

      {/* Pre-habilitation Plan */}
      <SectionCard
        title="Pre-Habilitation Plan"
        icon={<ShieldCheckIcon className="size-5 text-emerald-600" />}
      >
        <InfoCallout>
          <p className="break-words font-semibold">Preparing for Treatment:</p>
          <p className="mt-1 break-words">
            These actions should be taken <strong>before</strong> treatment
            starts to minimize risks and optimize your body's readiness for
            therapy. Discuss each item with your care team.
          </p>
        </InfoCallout>

        <PrehabChecklist actions={toxicity.prehabilitationPlan} />

        {toxicity.prehabilitationPlan.length === 0 && (
          <p className="break-words text-muted-foreground text-sm">
            No specific prehabilitation recommendations identified at this time.
          </p>
        )}
      </SectionCard>
    </div>
  );
}
