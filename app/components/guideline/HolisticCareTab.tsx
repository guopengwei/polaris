import {
  AlertCircle,
  AppleIcon,
  CheckCircle,
  HeartIcon,
  XCircle,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Markdown } from "~/components/ui/markdown";
import type { HolisticSection } from "~/lib/guideline/contract";
import { useTranslations } from "~/lib/i18n/context";

import { InfoCallout, SectionCard } from "./utils";

export function HolisticCareTab({ holistic }: { holistic: HolisticSection }) {
  const translations = useTranslations();
  const t = translations.dashboard.guidelines.components.holistic;
  const common = translations.common;

  const familialPatternLabels = {
    not_assessed: common.analysisReportWorkspace.interpretation.not_assessed,
    likely_familial: t.patterns.likelyFamilial,
    possibly_familial: t.patterns.possiblyFamilial,
    likely_sporadic: t.patterns.likelySporadic,
  };

  const familialPatternVariants = {
    not_assessed: "outline" as const,
    likely_familial: "destructive" as const,
    possibly_familial: "default" as const,
    likely_sporadic: "secondary" as const,
  };

  const supplementRecommendationIcons = {
    avoid: <XCircle className="size-4 text-destructive" />,
    use_with_caution: <AlertCircle className="size-4 text-amber-600" />,
    acceptable: <CheckCircle className="size-4 text-emerald-600" />,
  };

  const supplementRecommendationLabels: Record<string, string> = {
    avoid: common.recommendations.avoid,
    use_with_caution: common.recommendations.use_with_caution,
    acceptable: common.recommendations.acceptable,
  };

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* Nutritional Strategy */}
      <SectionCard
        title={t.nutritional.title}
        icon={<AppleIcon className="size-5 text-emerald-600" />}
      >
        {holistic.nutritionalStrategy.dietaryApproach ? (
          <>
            <div className="rounded-lg border bg-card p-4">
              <h4 className="mb-2 break-words font-semibold text-sm">
                {t.nutritional.dietaryApproach}
              </h4>
              <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2">
                {holistic.nutritionalStrategy.dietaryApproach}
              </Markdown>
            </div>

            {holistic.nutritionalStrategy.specificRecommendations.length >
              0 && (
              <div className="space-y-2">
                <h4 className="break-words font-semibold text-sm">
                  {t.nutritional.specificRecommendations}
                </h4>
                <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2">
                  {holistic.nutritionalStrategy.specificRecommendations
                    .map((rec) => rec.trim().replace(/^[•*-]\s+/, ""))
                    .map((rec) => `- ${rec}`)
                    .join("\n")}
                </Markdown>
              </div>
            )}

            {holistic.nutritionalStrategy.supplementInteractions.length > 0 && (
              <div className="space-y-3">
                <h4 className="break-words font-semibold text-sm">
                  {t.nutritional.supplementInteractions}
                </h4>
                <InfoCallout>
                  <p className="break-words font-semibold">
                    {t.nutritional.important}
                  </p>
                  <p className="mt-1 break-words">
                    {t.nutritional.supplementWarning}
                  </p>
                </InfoCallout>

                <div className="space-y-3">
                  {holistic.nutritionalStrategy.supplementInteractions.map(
                    (interaction) => (
                      <div
                        key={`${interaction.supplement}-${interaction.recommendation}`}
                        className="rounded-lg border bg-card p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <p className="break-words font-medium">
                            {interaction.supplement}
                          </p>
                          <div className="flex shrink-0 items-center gap-2">
                            {
                              supplementRecommendationIcons[
                                interaction.recommendation as keyof typeof supplementRecommendationIcons
                              ]
                            }
                            <span className="break-words text-sm capitalize">
                              {supplementRecommendationLabels[
                                interaction.recommendation
                              ] ??
                                interaction.recommendation.replace(/_/g, " ")}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 text-muted-foreground text-sm">
                          <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2">
                            {interaction.interaction}
                          </Markdown>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="break-words text-muted-foreground text-sm">
            {t.nutritional.notAvailable}
          </p>
        )}
      </SectionCard>

      {/* Psychosocial & Family */}
      <SectionCard
        title={t.psychosocial.title}
        icon={<HeartIcon className="size-5 text-rose-600" />}
      >
        {/* Heritable Risk Analysis */}
        {holistic.psychosocial.heritableRiskAnalysis && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <h4 className="break-words font-semibold text-sm">
                {t.psychosocial.heritableRisk}
              </h4>
              <Badge
                variant={
                  familialPatternVariants[
                    holistic.psychosocial.familialPattern
                  ] ?? "secondary"
                }
              >
                {familialPatternLabels[holistic.psychosocial.familialPattern] ??
                  common.messages.unknown}
              </Badge>
            </div>

            <div className="rounded-lg border bg-card p-4">
              <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2">
                {holistic.psychosocial.heritableRiskAnalysis}
              </Markdown>
            </div>

            {holistic.psychosocial.familialPattern !== "likely_sporadic" &&
              holistic.psychosocial.familialPattern !== "not_assessed" && (
                <InfoCallout>
                  <p className="break-words font-semibold">
                    {t.psychosocial.geneticCounseling}
                  </p>
                  <p className="mt-1 break-words">
                    {t.psychosocial.geneticCounselingDesc}
                  </p>
                </InfoCallout>
              )}
          </div>
        )}

        {/* Caregiver Guidance */}
        {holistic.psychosocial.caregiverGuidance && (
          <div className="mt-6 rounded-lg border border-blue-200 bg-info/5 p-4 dark:border-blue-900 dark:bg-blue-950">
            <h4 className="mb-2 break-words font-semibold text-sm">
              {t.psychosocial.caregiver}
            </h4>
            <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2">
              {holistic.psychosocial.caregiverGuidance}
            </Markdown>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
