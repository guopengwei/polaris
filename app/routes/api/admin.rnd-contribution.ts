import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  type AdminCampaignStatus,
  AdminMarketplaceActionError,
  queueCampaignPayout,
  requestAdminCampaignExport,
  updateCampaignStatus,
} from "~/lib/services/admin-rnd-contribution.server";
import {
  type CampaignExportQueueEnv,
  CampaignExportScheduleError,
} from "~/lib/services/campaign-exports.server";
import { requireUser } from "~/middlewares/auth-guard";

const logger = createLogger("admin.rnd-contribution");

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
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const errorsT = uiCopy.admin.dashboard.apiErrors;

  if (user.role !== "admin") {
    return data<IntentResponse>(
      { intent: "unknown", status: "error", message: errorsT.forbidden },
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
      { intent: "unknown", status: "error", message: errorsT.missingIntent },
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
        throw new AdminMarketplaceActionError(errorsT.campaignReferenceMissing);
      }
      if (typeof status !== "string") {
        throw new AdminMarketplaceActionError(errorsT.statusRequired);
      }

      const normalizedStatus = status as AdminCampaignStatus;
      const result = await updateCampaignStatus({
        campaignId,
        status: normalizedStatus,
        actorId: user.id,
        notes: typeof notes === "string" ? notes : null,
        messages: {
          invalidCampaignStatus: errorsT.invalidCampaignStatus,
          campaignNotFound: errorsT.campaignNotFound,
          patientConsentRequired: errorsT.patientConsentRequired,
          noPendingRewards: errorsT.noPendingRewards,
        },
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
        throw new AdminMarketplaceActionError(errorsT.campaignReferenceMissing);
      }
      if (typeof patientId !== "string" || patientId.length === 0) {
        throw new AdminMarketplaceActionError(errorsT.patientReferenceMissing);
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
        operationId: String(formData.get("operationId") ?? ""),
        observedConsentRevision: String(
          formData.get("observedConsentRevision") ?? "",
        ),
        messages: {
          invalidCampaignStatus: errorsT.invalidCampaignStatus,
          campaignNotFound: errorsT.campaignNotFound,
          patientConsentRequired: errorsT.patientConsentRequired,
          noPendingRewards: errorsT.noPendingRewards,
        },
        scheduleMessages: {
          queueNotConfigured: errorsT.internalServerError,
          releaseNotApproved:
            uiCopy.dashboard.marketplace.toasts.exports.releaseNotApproved,
          sectionRequired: uiCopy.common.messages.invalidRequest,
          startFailed: uiCopy.common.messages.pleaseTryAgain,
          consentChanged: errorsT.patientConsentRequired,
        },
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
        throw new AdminMarketplaceActionError(errorsT.campaignReferenceMissing);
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
        messages: {
          invalidCampaignStatus: errorsT.invalidCampaignStatus,
          campaignNotFound: errorsT.campaignNotFound,
          patientConsentRequired: errorsT.patientConsentRequired,
          noPendingRewards: errorsT.noPendingRewards,
        },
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
        message: errorsT.unsupportedIntent,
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

    logger.error("Admin R&D contribution action failed", undefined, error);
    return data<IntentResponse>(
      {
        intent,
        status: "error",
        message: errorsT.internalServerError,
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
