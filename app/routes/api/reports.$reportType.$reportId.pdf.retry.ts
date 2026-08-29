import {
  type Env,
  getQueueBinding,
  getRuntimeEnv,
} from "@workers/shared/bindings";
import {
  createReportPdfQueueMessage,
  enqueueReportPdfMessage,
} from "@workers/shared/queues";
import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";

import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  buildAnalysisReportDistributionError,
  getAnalysisReportDistributionBlock,
  parseReportPdfType,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function action({ request, params, context }: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const reportType = parseReportPdfType(params.reportType);
  const reportId = params.reportId?.trim();

  if (reportType !== "guideline" || !reportId) {
    return response({ ok: false, error: "report_not_found" }, 404);
  }

  const record = await resolveReportPdfRecord({ reportType, reportId });
  if (!record) {
    return response({ ok: false, error: "report_not_found" }, 404);
  }

  await assertPatientCapability(
    user.id,
    record.patientId,
    "analysis.standard.run",
  );

  let env = (context as { cloudflare?: { env?: Env } } | undefined)?.cloudflare
    ?.env;
  if (!env) {
    try {
      env = getRuntimeEnv();
    } catch {
      return response({ ok: false, error: "server_configuration_error" }, 500);
    }
  }

  const distributionBlock = getAnalysisReportDistributionBlock(record, env);
  if (distributionBlock) {
    return response(
      buildAnalysisReportDistributionError(record, distributionBlock),
      distributionBlock === "report_upgrade_required" ? 409 : 422,
    );
  }

  if (record.state === "ready") {
    return response({ ok: true, status: "ready" }, 200);
  }

  const queue = getQueueBinding(env, "pdf");
  if (!queue) {
    return response({ ok: false, error: "pdf_queue_unavailable" }, 503);
  }

  try {
    await enqueueReportPdfMessage(
      queue,
      createReportPdfQueueMessage({
        reportType,
        reportId,
        patientId: record.patientId,
        language: "en",
        metadata: { source: "stale-pdf-repair" },
      }),
    );
  } catch (error) {
    console.error("Failed to retry report PDF generation", {
      reportType,
      reportId,
      error: error instanceof Error ? error.message : String(error),
    });
    return response({ ok: false, error: "pdf_retry_failed" }, 503);
  }

  return response({ ok: true, status: "queued" }, 202);
}

function response(body: Record<string, unknown>, status: number) {
  return data(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
