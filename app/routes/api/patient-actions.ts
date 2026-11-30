import { data, redirect } from "react-router";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import { patientActionDiagnostics } from "~/lib/services/patient-action-diagnostics.server";
import { explainPatientAction } from "~/lib/services/patient-action-guidance.server";
import {
  getPatientActionDetails,
  getPatientActions,
} from "~/lib/services/patient-action-queries.server";
import { retryPatientAction } from "~/lib/services/patient-action-recovery.server";
import { resolvePatientAction } from "~/lib/services/patient-action-resolution.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/patient-actions";

const logger = /* @__PURE__ */ createLogger("api.patient-actions");

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireActionUser(request);
  const issueId = new URL(request.url).searchParams.get("issue");
  return data(
    issueId
      ? await getPatientActionDetails(params.patientId, user.id, issueId)
      : await getPatientActions(params.patientId, user.id),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function action({ request, params }: Route.ActionArgs) {
  const { user } = await requireActionUser(request);
  if (request.method !== "POST") throw new Response(null, { status: 405 });
  if (!request.headers.get("Content-Type")?.includes("application/json"))
    throw new Response(null, { status: 415 });
  const body = (await request.json()) as Record<string, unknown>;
  if (
    typeof body.intent !== "string" ||
    !["resolve", "draft", "retry", "explain", "fill"].includes(body.intent) ||
    typeof body.issueId !== "string" ||
    typeof body.idempotencyKey !== "string" ||
    !body.idempotencyKey.trim() ||
    body.idempotencyKey.length > 200 ||
    typeof body.sourceFingerprint !== "string" ||
    typeof body.expectedRevision !== "number"
  )
    return data({ error: "invalid_command" }, { status: 400 });
  const command = {
    patientId: params.patientId,
    actorId: user.id,
    issueId: body.issueId,
    idempotencyKey: body.idempotencyKey,
    sourceFingerprint: body.sourceFingerprint,
    expectedRevision: body.expectedRevision,
  };
  try {
    if (body.intent === "explain" || body.intent === "fill") {
      const { language } = await resolveRequestLanguage(request);
      return data({
        success: true,
        ...(await explainPatientAction({
          ...command,
          language,
          mode: body.intent,
        })),
      });
    }
    const result =
      body.intent === "retry"
        ? await retryPatientAction(command)
        : await resolvePatientAction({
            ...command,
            decision: body.decision,
            saveForLater: body.intent === "draft",
          });
    return data({ success: true, ...result });
  } catch (error) {
    if (!(error instanceof Response)) {
      if (body.intent === "explain" || body.intent === "fill")
        return data(
          { success: false, error: "guidance_unavailable" },
          { status: 503 },
        );
      logger.error("Patient action service failed", {
        intent: body.intent,
        codes: patientActionDiagnostics(error).codes.map(
          (code) => code.split(":")[0],
        ),
      });
      return data(
        { success: false, error: "service_unavailable" },
        { status: 503 },
      );
    }
    const text = await error.text();
    let details: Record<string, unknown> = { error: text || "request_failed" };
    try {
      details = JSON.parse(text) as Record<string, unknown>;
    } catch {
      /* Plain safe error codes. */
    }
    return data(
      { success: false, ...details },
      { status: error.status, headers: error.headers },
    );
  }
}

async function requireActionUser(request: Request) {
  try {
    return await requireUser(request);
  } catch (error) {
    const unauthorized =
      (error instanceof Response && error.status === 401) ||
      (error !== null &&
        typeof error === "object" &&
        "init" in error &&
        (error as { init?: { status?: number } }).init?.status === 401);
    const signInRedirect =
      error instanceof Response &&
      error.status >= 300 &&
      error.status < 400 &&
      error.headers.get("Location")?.startsWith("/auth/sign-in");
    // Router actions receive a normalized URL without the .data suffix.
    // JSON form submissions can therefore produce a typed 401, not a redirect.
    if (unauthorized || signInRedirect) {
      const origin = new URL(request.url).origin;
      try {
        const destination =
          request.headers.get("Referer") ??
          new URL(request.url).searchParams.get("returnTo") ??
          "";
        if (!destination) throw new Error("missing_return_destination");
        const source = new URL(destination, origin);
        if (
          source.origin === origin &&
          (source.pathname === "/dashboard" ||
            source.pathname.startsWith("/dashboard/"))
        ) {
          throw redirect(
            `/auth/sign-in?redirectTo=${encodeURIComponent(source.pathname + source.search)}`,
          );
        }
      } catch (candidate) {
        if (candidate instanceof Response) throw candidate;
      }
    }
    throw error;
  }
}
