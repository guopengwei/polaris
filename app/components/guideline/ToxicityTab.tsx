import { AlertTriangleIcon, ShieldCheckIcon } from "lucide-react";
import type { ToxicitySection } from "~/lib/guideline/contract";
import { useTranslations } from "~/lib/i18n/context";

import {
  InfoCallout,
  PrehabChecklist,
  SectionCard,
  SideEffectMatrix,
} from "./utils";

export function ToxicityTab({ toxicity }: { toxicity: ToxicitySection }) {
  const t = useTranslations().dashboard.guidelines.components.toxicity;

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* Side Effect Matrix */}
      <SectionCard
        title={t.matrix.title}
        icon={<AlertTriangleIcon className="size-5 text-amber-600" />}
      >
        <InfoCallout>
          <p className="break-words font-semibold">{t.matrix.understanding}</p>
          <ul className="mt-1 space-y-1 text-muted-foreground">
            <li className="break-words">
              <strong>{t.matrix.acuteLabel}</strong> {t.matrix.acuteDesc}
            </li>
            <li className="break-words">
              <strong>{t.matrix.cumulativeLabel}</strong>{" "}
              {t.matrix.cumulativeDesc}
            </li>
            <li className="break-words">
              <strong>{t.matrix.longTermLabel}</strong> {t.matrix.longTermDesc}
            </li>
          </ul>
        </InfoCallout>

        <SideEffectMatrix profiles={toxicity.sideEffectMatrix} />

        {toxicity.sideEffectMatrix.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950">
            <p className="break-words font-semibold text-sm">
              {t.matrix.importantNote}
            </p>
            <p className="mt-1 break-words text-muted-foreground text-sm">
              {t.matrix.importantNoteDesc}
            </p>
          </div>
        )}
      </SectionCard>

      {/* Pre-habilitation Plan */}
      <SectionCard
        title={t.prehab.title}
        icon={<ShieldCheckIcon className="size-5 text-emerald-600" />}
      >
        <InfoCallout>
          <p className="break-words font-semibold">{t.prehab.preparing}</p>
          <p className="mt-1 break-words">{t.prehab.preparingDesc}</p>
        </InfoCallout>

        <PrehabChecklist actions={toxicity.prehabilitationPlan} />

        {toxicity.prehabilitationPlan.length === 0 && (
          <p className="break-words text-muted-foreground text-sm">
            {t.prehab.notAvailable}
          </p>
        )}
      </SectionCard>
    </div>
  );
}
