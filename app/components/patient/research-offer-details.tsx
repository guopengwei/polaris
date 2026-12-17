import type { DataCampaign } from "~/lib/services/data-marketplace.server";

export function ResearchOfferDetails({
  campaign,
  rewardLabel,
}: {
  campaign: DataCampaign;
  rewardLabel: string;
}) {
  return (
    <>
      {" "}
      <p className="text-sm">
        {[
          campaign.requestorType,
          campaign.usageType,
          campaign.purpose,
          campaign.termsVersion,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <p className="font-medium text-sm">
        {rewardLabel.replace(
          "{amount}",
          `${campaign.rewardCurrency} ${(campaign.rewardValue / 100).toFixed(2)} · ${campaign.rewardType}`,
        )}
      </p>
    </>
  );
}
