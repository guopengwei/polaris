import type { SubmissionResult } from "@conform-to/react";
import { parseWithZod } from "@conform-to/zod/v3";
import { data, href } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { createLogger } from "~/lib/observability/logger";
import {
  createBiomarkerReading,
  getPatientLabResults,
} from "~/lib/services/patient-dashboard.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { createBiomarkerEntrySchema } from "~/lib/validations/patient-insights";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/biomarkers";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.managed-patients.$proxyPatientId.biomarkers",
);

type BiomarkerSubmissionResult = SubmissionResult<string[]>;

type BiomarkerActionResponse = {
  status: "success" | "error";
  message: string;
  submission?: BiomarkerSubmissionResult;
};

export const meta: Route.MetaFunction = ({ data, matches }) => {
  const fallbackTitle =
    getMetaDictionary(matches)?.dashboard?.biomarkers?.metaTitle;
  return pageTitle(data?.metaTitle ?? fallbackTitle);
};

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: { proxyPatientId?: string },
  ) => ({
    label: t("dashboard.biomarkers.breadcrumb"),
    to: loaderData?.proxyPatientId
      ? href("/dashboard/managed-patients/:proxyPatientId/biomarkers", {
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
  const language = await resolveEffectiveAiLanguage({
    request,
    user: proxyPatient,
  });
  const t = getMergedDictionary(language).dashboard.biomarkers;

  return data({
    proxyPatientId,
    biomarkersPromise: getPatientLabResults(proxyPatient.id, { limit: 200 }),
    metaTitle: t.metaTitle,
  });
}

export async function action({ request, params }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const proxyPatientId = params.proxyPatientId;
  if (!proxyPatientId) {
    throw new Response("proxy_patient_id_required", { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);

  const language = await resolveEffectiveAiLanguage({
    request,
    user: proxyPatient,
  });
  const dictionary = getMergedDictionary(language);
  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: createBiomarkerEntrySchema(dictionary, language),
  });

  if (submission.status !== "success") {
    return data<BiomarkerActionResponse>(
      {
        status: "error",
        message: "",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  try {
    const entry = submission.value;

    if (entry.resultType === "numeric") {
      await createBiomarkerReading({
        patientId: proxyPatient.id,
        biomarker: entry.biomarker,
        resultType: "numeric",
        value: entry.value,
        unit: entry.unit,
        referenceMin: entry.referenceMin,
        referenceMax: entry.referenceMax,
        observedAt: entry.observedAt,
      });
    } else {
      await createBiomarkerReading({
        patientId: proxyPatient.id,
        biomarker: entry.biomarker,
        resultType: "qualitative",
        stringValue: entry.stringValue,
        unit: entry.unit,
        observedAt: entry.observedAt,
      });
    }

    return data<BiomarkerActionResponse>(
      {
        status: "success",
        message: "",
        submission: submission.reply({ resetForm: true }),
      },
      { status: 200 },
    );
  } catch (error) {
    logger.error("Biomarker entry error", undefined, error);
    return data<BiomarkerActionResponse>(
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
export { default } from "~/routes/dashboard/biomarkers";
