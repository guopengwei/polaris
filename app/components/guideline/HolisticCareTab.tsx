import type { HolisticSection } from "@workers/guideline/types";
import {
  AlertCircle,
  AppleIcon,
  CheckCircle,
  HeartIcon,
  XCircle,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Markdown } from "~/components/ui/markdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { useTranslations } from "~/lib/i18n/context";

import { InfoCallout, SectionCard } from "./utils";

export function HolisticCareTab({ holistic }: { holistic: HolisticSection }) {
  const translations = useTranslations();
  const t = translations.dashboard.guidelines.components.holistic;
  const common = translations.common;

  const familialPatternLabels = {
    likely_familial: t.patterns.likelyFamilial,
    possibly_familial: t.patterns.possiblyFamilial,
    likely_sporadic: t.patterns.likelySporadic,
  };

  const familialPatternVariants = {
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

                <div className="overflow-x-auto rounded-lg border">
                  <Table className="[&_th]:!whitespace-normal [&_td]:!whitespace-normal [&_td]:break-words [&_td]:align-top [&_th]:align-top">
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t.nutritional.table.supplement}</TableHead>
                        <TableHead>{t.nutritional.table.interaction}</TableHead>
                        <TableHead className="w-[150px]">
                          {t.nutritional.table.recommendation}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {holistic.nutritionalStrategy.supplementInteractions.map(
                        (interaction, idx) => (
                          <TableRow
                            key={`${interaction.supplement}-${interaction.recommendation}-${idx}`}
                          >
                            <TableCell className="break-words font-medium">
                              {interaction.supplement}
                            </TableCell>
                            <TableCell className="break-words text-sm">
                              <Markdown className="[&>*]:overflow-wrap-anywhere space-y-2">
                                {interaction.interaction}
                              </Markdown>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {
                                  supplementRecommendationIcons[
                                    interaction.recommendation as keyof typeof supplementRecommendationIcons
                                  ]
                                }
                                <span className="break-words text-sm capitalize">
                                  {supplementRecommendationLabels[
                                    interaction.recommendation
                                  ] ??
                                    interaction.recommendation.replace(
                                      /_/g,
                                      " ",
                                    )}
                                </span>
                              </div>
                            </TableCell>
                          </TableRow>
                        ),
                      )}
                    </TableBody>
                  </Table>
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

            {holistic.psychosocial.familialPattern !== "likely_sporadic" && (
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
          <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950">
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
