import type { SubmissionResult } from "@conform-to/react";
import { parseWithZod } from "@conform-to/zod/v3";
import { data, href } from "react-router";
import {
  detectSelfReportAcuteRisk,
  getCaregiverAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { isCaregiverRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  createSelfReportEntry,
  getPatientSelfReports,
} from "~/lib/services/patient-dashboard.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { createSelfReportEntrySchema } from "~/lib/validations/patient-insights";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/self-reports";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.managed-patients.$proxyPatientId.self-reports",
);

type SelfReportSubmissionResult = SubmissionResult<string[]>;

type SelfReportActionResponse = {
  status: "success" | "error" | "urgent";
  message: string;
  submission?: SelfReportSubmissionResult;
};

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.dashboard?.selfReports?.breadcrumb);

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: { proxyPatientId?: string },
  ) => ({
    label: t("dashboard.selfReports.breadcrumb"),
    to: loaderData?.proxyPatientId
      ? href("/dashboard/managed-patients/:proxyPatientId/self-reports", {
          proxyPatientId: loaderData.proxyPatientId,
        })
      : undefined,
  }),
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }
  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("proxy_patient_id_required", { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  return data({
    proxyPatientId,
    reportsPromise: getPatientSelfReports(proxyPatient.id, { limit: 120 }),
  });
}

export async function action({ request, params }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("proxy_patient_id_required", { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);

  const { language } = await resolveRequestLanguage(request);
  const dictionary = getMergedDictionary(language);
  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: createSelfReportEntrySchema(dictionary),
  });

  if (submission.status !== "success") {
    return data<SelfReportActionResponse>(
      {
        status: "error",
        message: "",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  const entry = submission.value;
  const acuteRisk = detectSelfReportAcuteRisk(entry);
  try {
    const savedEntry = await createSelfReportEntry({
      patientId: proxyPatient.id,
      actorId: user.id,
      category: entry.category,
      recordedAt: entry.recordedAt,
      symptom: entry.symptom,
      severity: entry.severity,
      notes: entry.notes,
    });

    return data<SelfReportActionResponse>(
      {
        status: savedEntry.acuteRisk ? "urgent" : "success",
        message: savedEntry.acuteRisk
          ? getCaregiverAcuteRiskResponse(language)
          : "",
        submission: submission.reply({ resetForm: true }),
      },
      { status: 200 },
    );
  } catch (error) {
    logger.error("Self report entry error", undefined, error);
    if (acuteRisk) {
      return data<SelfReportActionResponse>(
        {
          status: "urgent",
          message: `${getCaregiverAcuteRiskResponse(language)} ${dictionary.dashboard.selfReports.toasts.saveError}`,
          submission: submission.reply(),
        },
        { status: 500 },
      );
    }
    return data<SelfReportActionResponse>(
      {
        status: "error",
        message: "",
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
export { default } from "~/routes/dashboard/self-reports";
