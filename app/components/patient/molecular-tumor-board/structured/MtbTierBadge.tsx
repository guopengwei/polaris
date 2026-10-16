import { useId } from "react";
import { Badge } from "~/components/ui/badge";
import type { MtbTier } from "~/lib/analysis-report/mtb-result";
import {
  type MtbResultLabels,
  mtbTierBasis,
  mtbTierLabel,
} from "~/lib/analysis-report/mtb-result-markdown";
export function MtbTierBadge({
  tier,
  labels,
}: {
  tier: MtbTier;
  labels: MtbResultLabels;
}) {
  const id = useId();
  return (
    <div className="space-y-1">
      <Badge
        variant="outline"
        className="whitespace-normal text-start"
        aria-describedby={tier.basis === "none" ? undefined : id}
      >
        {mtbTierLabel(tier, labels)}
      </Badge>
      {tier.basis !== "none" && (
        <p id={id} className="text-muted-foreground text-xs">
          {mtbTierBasis(tier, labels)}
        </p>
      )}
    </div>
  );
}
