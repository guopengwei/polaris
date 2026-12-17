import { describe, expect, it } from "vitest";
import {
  CampaignExportScheduleError,
  scheduleCampaignExport,
} from "~/lib/services/campaign-exports.server";

describe("campaign export release gate", () => {
  it("does not enqueue research exports before de-identification approval", async () => {
    await expect(
      scheduleCampaignExport(
        {},
        {
          patientId: crypto.randomUUID(),
          campaignId: crypto.randomUUID(),
          requestedBy: crypto.randomUUID(),
          operationId: crypto.randomUUID(),
          observedConsentRevision: "revision-1",
          initiatedBy: "patient",
        },
      ),
    ).rejects.toBeInstanceOf(CampaignExportScheduleError);
  });
});
