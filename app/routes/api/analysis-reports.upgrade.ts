import { type Env, getRuntimeEnv } from "@workers/shared/bindings";
import type { ActionFunctionArgs } from "react-router";
import { data } from "react-router";
import { AnalysisReportUpgradeError } from "~/lib/analysis-report/upgrade-grants";
import { isAnalysisReportEngine } from "~/lib/analysis-report/versioning";
import { createLogger } from "~/lib/observability/logger";
import { requestPersistedAnalysisReportUpgrade } from "~/lib/services/analysis-report-upgrade-request.server";
import { requireUser } from "~/middlewares/auth-guard";

const logger = /* @__PURE__ */ createLogger("api.analysis-reports.upgrade");

export async function action({ request, context }: ActionFunctionArgs) {
  const { user } = await requireUser(request);
  const form = await request.formData();
  const engine = form.get("engine");
  const artifactId = form.get("artifactId");

  if (
    !isAnalysisReportEngine(engine) ||
    typeof artifactId !== "string" ||
    !artifactId.trim()
  ) {
    return response({ ok: false, error: "invalid_upgrade_request" }, 400);
  }

  let env = (context as { cloudflare?: { env?: Env } } | undefined)?.cloudflare
    ?.env;
  if (!env) {
    try {
      env = getRuntimeEnv();
    } catch {
      return response({ ok: false, error: "server_configuration_error" }, 500);
    }
  }

  try {
    const result = await requestPersistedAnalysisReportUpgrade({
      env,
      actor: { id: user.id, role: user.role },
      engine,
      artifactId: artifactId.trim(),
    });
    return response({ ok: true, ...result }, 202);
  } catch (error) {
    if (error instanceof Response) throw error;
    if (error instanceof AnalysisReportUpgradeError) {
      const status =
        error.code === "forbidden"
          ? 403
          : error.code === "report_dependency_upgrade_required"
            ? 409
            : error.code === "unsupported_report_version"
              ? 422
              : 409;
      return response(
        {
          ok: false,
          error: error.code,
          ...(error.details ? { details: error.details } : {}),
        },
        status,
      );
    }
    logger.error(
      "Analysis report upgrade scheduling failed",
      { engine },
      error,
    );
    return response({ ok: false, error: "report_upgrade_failed" }, 500);
  }
}

function response(body: Record<string, unknown>, status: number) {
  return data(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
