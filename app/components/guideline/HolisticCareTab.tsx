import type { HolisticSection } from "@workers/guideline/types";
import {
  AlertCircle,
  AppleIcon,
  CheckCircle,
  HeartIcon,
  XCircle,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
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
  const t = useTranslations().dashboard.guidelines.components.holistic;

  const familialPatternLabels = {
    likely_familial:
      t?.patterns?.likelyFamilial ?? "Likely Familial (Hereditary)",
    possibly_familial: t?.patterns?.possiblyFamilial ?? "Possibly Familial",
    likely_sporadic:
      t?.patterns?.likelySporadic ?? "Likely Sporadic (Non-hereditary)",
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

  return (
    <div className="w-full min-w-0 space-y-6 py-4">
      {/* Nutritional Strategy */}
      <SectionCard
        title={t?.nutritional?.title ?? "Nutritional Precision"}
        icon={<AppleIcon className="size-5 text-emerald-600" />}
      >
        {holistic.nutritionalStrategy.dietaryApproach ? (
          <>
            <div className="rounded-lg border bg-card p-4">
              <h4 className="mb-2 break-words font-semibold text-sm">
                {t?.nutritional?.dietaryApproach ?? "Dietary Strategy:"}
              </h4>
              <p className="break-words text-sm">
                {holistic.nutritionalStrategy.dietaryApproach}
              </p>
            </div>

            {holistic.nutritionalStrategy.specificRecommendations.length >
              0 && (
              <div className="space-y-2">
                <h4 className="break-words font-semibold text-sm">
                  {t?.nutritional?.specificRecommendations ??
                    "Specific Recommendations:"}
                </h4>
                <ul className="space-y-2">
                  {holistic.nutritionalStrategy.specificRecommendations.map(
                    (rec, idx) => (
                      <li
                        key={`${rec.slice(0, 30)}-${idx}`}
                        className="flex gap-2 text-sm"
                      >
                        <span className="text-primary">•</span>
                        <span className="break-words">{rec}</span>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            )}

            {holistic.nutritionalStrategy.supplementInteractions.length > 0 && (
              <div className="space-y-3">
                <h4 className="break-words font-semibold text-sm">
                  {t?.nutritional?.supplementInteractions ??
                    "Supplement Interactions:"}
                </h4>
                <InfoCallout>
                  <p className="break-words font-semibold">
                    {t?.nutritional?.important ?? "Important:"}
                  </p>
                  <p className="mt-1 break-words">
                    {t?.nutritional?.supplementWarning ??
                      "Some supplements can interfere with your treatment. Review this list with your oncologist before taking any supplements, herbs, or vitamins."}
                  </p>
                </InfoCallout>

                <div className="overflow-x-auto rounded-lg border">
                  <Table className="[&_th]:!whitespace-normal [&_td]:!whitespace-normal [&_td]:break-words [&_td]:align-top [&_th]:align-top">
                    <TableHeader>
                      <TableRow>
                        <TableHead>
                          {t?.nutritional?.table?.supplement ?? "Supplement"}
                        </TableHead>
                        <TableHead>
                          {t?.nutritional?.table?.interaction ?? "Interaction"}
                        </TableHead>
                        <TableHead className="w-[150px]">
                          {t?.nutritional?.table?.recommendation ??
                            "Recommendation"}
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
                              {interaction.interaction}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {
                                  supplementRecommendationIcons[
                                    interaction.recommendation as keyof typeof supplementRecommendationIcons
                                  ]
                                }
                                <span className="break-words text-sm capitalize">
                                  {interaction.recommendation.replace(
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
            {t?.nutritional?.notAvailable ??
              "Nutritional strategy information not available"}
          </p>
        )}
      </SectionCard>

      {/* Psychosocial & Family */}
      <SectionCard
        title={t?.psychosocial?.title ?? "Psychosocial & Family Considerations"}
        icon={<HeartIcon className="size-5 text-rose-600" />}
      >
        {/* Heritable Risk Analysis */}
        {holistic.psychosocial.heritableRiskAnalysis && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <h4 className="break-words font-semibold text-sm">
                {t?.psychosocial?.heritableRisk ?? "Heritable Risk Analysis:"}
              </h4>
              <Badge
                variant={
                  familialPatternVariants[holistic.psychosocial.familialPattern]
                }
              >
                {familialPatternLabels[holistic.psychosocial.familialPattern]}
              </Badge>
            </div>

            <div className="rounded-lg border bg-card p-4">
              <p className="overflow-wrap-anywhere break-words text-sm">
                {holistic.psychosocial.heritableRiskAnalysis}
              </p>
            </div>

            {holistic.psychosocial.familialPattern !== "likely_sporadic" && (
              <InfoCallout>
                <p className="break-words font-semibold">
                  {t?.psychosocial?.geneticCounseling ??
                    "Genetic Counseling Recommended:"}
                </p>
                <p className="mt-1 break-words">
                  {t?.psychosocial?.geneticCounselingDesc ??
                    "Based on the analysis, you may benefit from genetic counseling and testing. This can help identify hereditary cancer syndromes (like Lynch syndrome or BRCA mutations) that could affect treatment decisions and screening recommendations for family members."}
                </p>
              </InfoCallout>
            )}
          </div>
        )}

        {/* Caregiver Guidance */}
        {holistic.psychosocial.caregiverGuidance && (
          <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950">
            <h4 className="mb-2 break-words font-semibold text-sm">
              {t?.psychosocial?.caregiver ??
                "For Your Support Team / Caregiver:"}
            </h4>
            <p className="break-words text-sm">
              {holistic.psychosocial.caregiverGuidance}
            </p>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
