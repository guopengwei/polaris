import { getRuntimeEnv } from "@workers/shared/bindings";
import { data } from "react-router";
import { ProfessionalToolsPanel } from "~/components/explore/professional-tools-panel";
import { PageHeader } from "~/components/layout/page-header";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import {
  getHisExportResult,
  getHisExportStatus,
  getLatestCompletedGuideline,
  getPatientEducationResult,
  getPatientEducationStatus,
  scheduleHisExportJob,
  schedulePatientEducationJob,
} from "~/lib/services/pro-reports.server";
import { getUserLanguage } from "~/lib/services/user-language.server";
import { readTaskOperationId } from "~/lib/task-state";
import type { Route } from "./+types/professional-tools";

const HIS_EXPORT_INTENT = "scheduleHisExport";
const PATIENT_EDUCATION_INTENT = "schedulePatientEducation";

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const patientId = params.patientId;
  if (!patientId) throw new Response(null, { status: 400 });
  const access = await requirePatientWorkspaceCapability(
    request,
    patientId,
    "professional-report.run",
  );
  const [latestGuideline, hisExportJob, patientEducationJob] =
    await Promise.all([
      getLatestCompletedGuideline(patientId, "caregiver"),
      getHisExportStatus(patientId),
      getPatientEducationStatus(patientId),
    ]);
  const env = context.cloudflare.env;
  const [hisExportResult, patientEducationResult] = await Promise.all([
    getHisExportResult(hisExportJob?.resultRef, env),
    getPatientEducationResult(patientEducationJob?.resultRef, env),
  ]);
  return data({
    access,
    latestGuideline,
    hisExportJob,
    hisExportResult,
    patientEducationJob,
    patientEducationResult,
  });
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const patientId = params.patientId;
  if (!patientId) throw new Response(null, { status: 400 });
  const access = await requirePatientWorkspaceCapability(
    request,
    patientId,
    "professional-report.run",
  );
  const formData = await request.formData();
  const intent = formData.get("intent");
  const operationId = readTaskOperationId(formData);
  const { language } = await resolveRequestLanguage(request);
  const copy = getMergedDictionary(language);
  const env = context.cloudflare?.env ?? getRuntimeEnv();
  const aiLanguage = await getUserLanguage(access.actor.id);
  try {
    if (intent === HIS_EXPORT_INTENT) {
      const guidelineJobId = formData.get("guidelineJobId");
      if (typeof guidelineJobId !== "string" || !guidelineJobId.trim()) {
        return data(
          {
            success: false,
            intent,
            operationId,
            error: copy.common.messages.invalidRequest,
          },
          { status: 400 },
        );
      }
      const jobId = await scheduleHisExportJob(env, {
        patientId,
        userId: access.billingOwner.userId,
        userRole: access.actor.role,
        language: aiLanguage,
        guidelineJobId: guidelineJobId.trim(),
        audience: "caregiver",
      });
      return data({ success: true, intent, jobId, operationId });
    }
    if (intent === PATIENT_EDUCATION_INTENT) {
      const jobId = await schedulePatientEducationJob(env, {
        patientId,
        userId: access.billingOwner.userId,
        userRole: access.actor.role,
        language: aiLanguage,
      });
      return data({ success: true, intent, jobId, operationId });
    }
    return data(
      { success: false, error: copy.common.messages.invalidAction },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof PaymentRequiredError) {
      return data(
        {
          success: false,
          intent,
          operationId,
          error: "payment_required",
          creditBalance: error.creditBalance,
          freeTrialRemaining: error.freeTrialRemaining,
        },
        { status: 402 },
      );
    }
    return data(
      {
        success: false,
        intent,
        operationId,
        error: error instanceof Error ? error.message : copy.errors.unexpected,
      },
      { status: 400 },
    );
  }
}

export default function SupportProfessionalToolsRoute({
  loaderData,
}: Route.ComponentProps) {
  const t = useTranslations().dashboard.caregiver.professionalTools;
  return (
    <div className="space-y-6">
      <PageHeader
        as="h2"
        size="md"
        title={t.title}
        description={t.description}
      />
      <ProfessionalToolsPanel
        patientScope={loaderData.access.patientId}
        latestGuideline={loaderData.latestGuideline}
        hisExportJob={loaderData.hisExportJob}
        hisExportResult={loaderData.hisExportResult}
        patientEducationJob={loaderData.patientEducationJob}
        patientEducationResult={loaderData.patientEducationResult}
      />
    </div>
  );
}
