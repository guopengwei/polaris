import type { ActionFunctionArgs } from "react-router";
import { createLogger } from "~/lib/observability/logger";

import {
  retryFailedCurrentCaseTrialsBatch,
  retryFailedDocumentsBatch,
  runCurrentCaseReprocessingBatch,
} from "~/lib/services/current-case-reprocessing.server";

const logger = /* @__PURE__ */ createLogger("api.internal.case-reprocessing");

type CaseReprocessingEnv = Env & {
  CLINICAL_REPROCESS_TOKEN?: string;
};

type CloudflareActionArgs = ActionFunctionArgs & {
  context: ActionFunctionArgs["context"] & {
    cloudflare: { env: CaseReprocessingEnv };
  };
};

export async function caseReprocessingTokenMatches(
  provided: string | null,
  expected: string | undefined,
): Promise<boolean> {
  if (!provided || !expected) return false;
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const providedBytes = new Uint8Array(providedHash);
  const expectedBytes = new Uint8Array(expectedHash);
  let difference = 0;
  for (let index = 0; index < expectedBytes.length; index += 1) {
    difference |= (providedBytes[index] ?? 0) ^ (expectedBytes[index] ?? 0);
  }
  return difference === 0;
}

function bearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (!authorization) return null;
  const [scheme, token] = authorization.split(/\s+/u);
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
}

export async function action({
  request,
  context,
}: CloudflareActionArgs): Promise<Response> {
  if (request.method.toUpperCase() !== "POST") {
    return Response.json({ error: "method_not_allowed" }, { status: 405 });
  }

  const env = context.cloudflare.env;
  if (!env.CLINICAL_REPROCESS_TOKEN) {
    return Response.json(
      { error: "case_reprocessing_disabled" },
      { status: 503 },
    );
  }
  if (
    !(await caseReprocessingTokenMatches(
      bearerToken(request),
      env.CLINICAL_REPROCESS_TOKEN,
    ))
  ) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const adminUserId = env.ADMIN_USER_IDS?.split(",")
    .map((value) => value.trim())
    .find(Boolean);
  if (!adminUserId) {
    return Response.json(
      { error: "case_reprocessing_admin_missing" },
      { status: 503 },
    );
  }

  const url = new URL(request.url);
  try {
    const write = url.searchParams.get("write") === "true";
    const scope =
      url.searchParams.get("scope") ?? (write ? null : "all-current");
    if (
      scope !== "all-current" &&
      scope !== "failed-trials" &&
      scope !== "failed-documents"
    )
      return Response.json(
        { error: "case_reprocessing_scope_required" },
        { status: 400 },
      );
    const operation =
      scope === "failed-trials"
        ? retryFailedCurrentCaseTrialsBatch
        : scope === "failed-documents"
          ? retryFailedDocumentsBatch
          : runCurrentCaseReprocessingBatch;
    const report = await operation(env, {
      write,
      batchId: url.searchParams.get("batchId") ?? "",
      adminUserId,
      cursor: url.searchParams.get("cursor") ?? undefined,
      limit: Number.parseInt(url.searchParams.get("limit") ?? "5", 10),
      generation: Number.parseInt(
        url.searchParams.get("generation") ?? "1",
        10,
      ),
      assessmentLimit: Number.parseInt(
        url.searchParams.get("assessmentLimit") ?? "100",
        10,
      ),
    });
    return Response.json(report, {
      headers: { "cache-control": "no-store" },
    });
  } catch (error) {
    const code =
      error instanceof Error &&
      [
        "case_reprocessing_batch_id_invalid",
        "case_reprocessing_admin_invalid",
      ].includes(error.message)
        ? error.message
        : "case_reprocessing_failed";
    logger.error("Case reprocessing request failed", { code });
    return Response.json({ error: code }, { status: 400 });
  }
}
