import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";

import {
  type AdminCampaignStatus,
  AdminMarketplaceActionError,
  queueCampaignPayout,
  requestAdminCampaignExport,
  updateCampaignStatus,
} from "~/lib/services/admin-marketplace.server";
import {
  type CampaignExportQueueEnv,
  CampaignExportScheduleError,
} from "~/lib/services/campaign-exports.server";
import { requireUser } from "~/middlewares/auth-guard";

type AdminMarketplaceIntent =
  | "update-campaign-status"
  | "request-export"
  | "queue-payout";

type IntentResponse =
  | {
      intent: AdminMarketplaceIntent;
      status: "success";
      data?: Record<string, unknown>;
    }
  | {
      intent: AdminMarketplaceIntent | "unknown";
      status: "error";
      message: string;
    };

export async function action({ request, context }: ActionFunctionArgs) {
  const { user } = await requireUser(request.headers);
  if (user.role !== "admin") {
    return data<IntentResponse>(
      { intent: "unknown", status: "error", message: "Unauthorized." },
      { status: 403 },
    );
  }

  if (request.method !== "POST") {
    return data({ error: "method_not_allowed" }, { status: 405 });
  }

  const formData = await request.formData();
  const intentValue = formData.get("intent");
  if (typeof intentValue !== "string") {
    return data<IntentResponse>(
      { intent: "unknown", status: "error", message: "Missing intent." },
      { status: 400 },
    );
  }

  const intent = intentValue as AdminMarketplaceIntent;

  try {
    if (intent === "update-campaign-status") {
      const campaignId = formData.get("campaignId");
      const status = formData.get("status");
      const notes = formData.get("notes");

      if (typeof campaignId !== "string" || campaignId.length === 0) {
        throw new AdminMarketplaceActionError("Campaign reference missing.");
      }
      if (typeof status !== "string") {
        throw new AdminMarketplaceActionError("Status is required.");
      }

      const normalizedStatus = status as AdminCampaignStatus;
      const result = await updateCampaignStatus({
        campaignId,
        status: normalizedStatus,
        actorId: user.id,
        notes: typeof notes === "string" ? notes : null,
      });

      return data<IntentResponse>(
        {
          intent,
          status: "success",
          data: {
            campaignId: result.campaignId,
            status: result.status,
          },
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    if (intent === "request-export") {
      const campaignId = formData.get("campaignId");
      const patientId = formData.get("patientId");
      if (typeof campaignId !== "string" || campaignId.length === 0) {
        throw new AdminMarketplaceActionError("Campaign reference missing.");
      }
      if (typeof patientId !== "string" || patientId.length === 0) {
        throw new AdminMarketplaceActionError("Patient reference missing.");
      }

      const includeDocuments = parseBoolean(formData.get("includeDocuments"));
      const includeBiomarkers = parseBoolean(formData.get("includeBiomarkers"));
      const includeTimeline = parseBoolean(formData.get("includeTimeline"));

      const env = (context.cloudflare?.env ?? {}) as CampaignExportQueueEnv;
      const result = await requestAdminCampaignExport({
        campaignId,
        patientId,
        actorId: user.id,
        env,
        includeDocuments,
        includeBiomarkers,
        includeTimeline,
      });

      return data<IntentResponse>(
        {
          intent,
          status: "success",
          data: {
            jobId: result.jobId,
            campaignId,
            patientId,
          },
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    if (intent === "queue-payout") {
      const campaignId = formData.get("campaignId");
      if (typeof campaignId !== "string" || campaignId.length === 0) {
        throw new AdminMarketplaceActionError("Campaign reference missing.");
      }
      const processor = formData.get("processor");
      const queue = context.cloudflare?.env?.PAYMENT_QUEUE;

      const result = await queueCampaignPayout({
        campaignId,
        actorId: user.id,
        processor:
          typeof processor === "string" && processor.length > 0
            ? processor
            : undefined,
        queue,
      });

      return data<IntentResponse>(
        {
          intent,
          status: "success",
          data: {
            batchId: result.batchId,
            itemCount: result.itemCount,
            queued: result.queued,
          },
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return data<IntentResponse>(
      {
        intent,
        status: "error",
        message: "Unsupported admin marketplace intent.",
      },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof AdminMarketplaceActionError) {
      return data<IntentResponse>(
        { intent, status: "error", message: error.message },
        { status: error.statusCode },
      );
    }

    if (error instanceof CampaignExportScheduleError) {
      return data<IntentResponse>(
        { intent, status: "error", message: error.message },
        { status: error.statusCode },
      );
    }

    console.error("Admin marketplace action failed", error);
    return data<IntentResponse>(
      {
        intent,
        status: "error",
        message: "Internal server error.",
      },
      { status: 500 },
    );
  }
}

function parseBoolean(value: FormDataEntryValue | null, defaultValue = true) {
  if (value == null) return defaultValue;
  const normalized = String(value).toLowerCase();
  if (["true", "1", "on", "yes"].includes(normalized)) return true;
  if (["false", "0", "off", "no"].includes(normalized)) return false;
  return defaultValue;
}
