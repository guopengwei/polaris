import { persistReportEmailDelivery } from "@workers/notifications/report-email-delivery";
import type { Env } from "@workers/shared/bindings";
import {
  createReportEmailQueueMessage,
  enqueueReportEmailMessage,
} from "@workers/shared/queues";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data } from "react-router";
import { sha256Hex } from "~/lib/crypto/hash";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  REPORT_EMAIL_RATE_LIMIT,
  reportEmailRequestSchema,
} from "~/lib/services/report-email.server";
import {
  buildAnalysisReportDistributionError,
  getAnalysisReportDistributionBlock,
  parseReportPdfType,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";
import {
  createRateLimitKey,
  requireRateLimit,
} from "~/lib/utils/rate-limit.server";
import { requireUser } from "~/middlewares/auth-guard";

type ReportEmailActionResponse =
  | { ok: true }
  | {
      ok: false;
      error:
        | "method_not_allowed"
        | "invalid_json"
        | "invalid_email"
        | "not_found"
        | "pdf_generating"
        | "pdf_unavailable"
        | "report_revision_changed"
        | "report_upgrade_required"
        | "unsupported_report_version"
        | "invalid_report_manifest"
        | "unverified_report_evidence"
        | "notification_queue_unavailable";
      code?: string;
      artifactId?: string;
      engine?: string | null;
      promptVersion?: number;
      schemaVersion?: number;
      targetPromptVersion?: number;
      targetSchemaVersion?: number;
      upgradeEligible?: boolean;
    };

function createMethodNotAllowedResponse() {
  return data<ReportEmailActionResponse>(
    { ok: false, error: "method_not_allowed" },
    {
      status: 405,
      headers: {
        Allow: "POST",
      },
    },
  );
}

export function loader(_args: LoaderFunctionArgs) {
  return createMethodNotAllowedResponse();
}

export async function action({ request, params, context }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return createMethodNotAllowedResponse();
  }

  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const reportType = parseReportPdfType(params.reportType);
  const reportId = params.reportId?.trim();

  if (!reportType || !reportId) {
    return data<ReportEmailActionResponse>(
      { ok: false, error: "not_found" },
      { status: 404 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return data<ReportEmailActionResponse>(
      { ok: false, error: "invalid_json" },
      { status: 400 },
    );
  }

  const parsedPayload = reportEmailRequestSchema.safeParse(payload);
  if (!parsedPayload.success) {
    return data<ReportEmailActionResponse>(
      { ok: false, error: "invalid_email" },
      { status: 400 },
    );
  }

  const record = await resolveReportPdfRecord({
    reportType,
    reportId,
  });

  if (!record) {
    return data<ReportEmailActionResponse>(
      { ok: false, error: "not_found" },
      { status: 404 },
    );
  }

  const access = await assertPatientCapability(
    user.id,
    record.patientId,
    "document.write",
  );

  if (
    reportType === "patient-education" &&
    record.state === "ready" &&
    (!record.educationSourceRef ||
      parsedPayload.data.sourceRevision !==
        (await sha256Hex(record.educationSourceRef)))
  ) {
    return data<ReportEmailActionResponse>(
      { ok: false, error: "report_revision_changed" },
      { status: 409 },
    );
  }

  const runtimeEnv = (
    context as unknown as {
      cloudflare?: {
        env?: Env & { NOTIFICATION_QUEUE?: Queue };
      };
    }
  )?.cloudflare?.env;
  const distributionBlock = getAnalysisReportDistributionBlock(
    record,
    runtimeEnv ?? {},
  );
  if (distributionBlock) {
    return data<ReportEmailActionResponse>(
      buildAnalysisReportDistributionError(record, distributionBlock),
      {
        status: distributionBlock === "report_upgrade_required" ? 409 : 422,
      },
    );
  }

  if (record.state === "generating") {
    return data<ReportEmailActionResponse>(
      { ok: false, error: "pdf_generating" },
      { status: 409 },
    );
  }

  if (record.state === "failed" || !record.pdfKey) {
    return data<ReportEmailActionResponse>(
      { ok: false, error: "pdf_unavailable" },
      { status: 410 },
    );
  }

  await requireRateLimit(
    createRateLimitKey(user.id, "report_email", `${reportType}:${reportId}`),
    REPORT_EMAIL_RATE_LIMIT,
    "Too many report email requests",
  );

  const queue = runtimeEnv?.NOTIFICATION_QUEUE;

  if (!queue || !runtimeEnv) {
    return data<ReportEmailActionResponse>(
      { ok: false, error: "notification_queue_unavailable" },
      { status: 503 },
    );
  }

  const message = createReportEmailQueueMessage({
    to: parsedPayload.data.to,
    language,
    reportType,
    reportId,
    patientId: record.patientId,
    pdfR2Key: record.pdfKey,
    requestedBy: user.id,
    fileName: record.fileName,
  });

  if (
    (await persistReportEmailDelivery(runtimeEnv, message, {
      record,
      access,
    })) === false
  ) {
    return data<ReportEmailActionResponse>(
      { ok: false, error: "pdf_unavailable" },
      { status: 410 },
    );
  }
  try {
    await enqueueReportEmailMessage(queue, message);
  } catch {
    /* The scheduled attachment dispatcher recovers the persisted request. */
  }

  return data<ReportEmailActionResponse>({ ok: true }, { status: 202 });
}
