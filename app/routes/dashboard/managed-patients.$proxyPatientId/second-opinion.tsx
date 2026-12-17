import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { data, href, type MetaFunction, useLoaderData } from "react-router";
import { SecondOpinionWorkspace } from "~/components/second-opinion/second-opinion-workspace";
import { isAnalysisReportV2Enabled } from "~/lib/analysis-report/versioning";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  guidelineJobs,
  patientContextSnapshots,
  secondOpinionReports,
} from "~/lib/database/schema";
import { getSnapshotConditionLabel } from "~/lib/documents/metadata-contracts";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguageResolution } from "~/lib/i18n/effective-language.server";
import { recordAiLanguageResolution } from "~/lib/i18n/language-observability.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  fetchSecondOpinionJobs,
  fetchSecondOpinionReports,
} from "~/lib/queries/second-opinion.server";
import {
  type SecondOpinionActionData as ActionData,
  getSecondOpinionReportPage,
  getWorkspacePresentation,
  type SecondOpinionWorkspaceData,
} from "~/lib/second-opinion/workspace";
import { getSnapshotDataHash } from "~/lib/services/patient-context.server";
import { getLatestPatientSnapshot } from "~/lib/services/patient-snapshot-read.server";
import { PaymentRequiredError } from "~/lib/services/payment-gate.server";
import {
  getProxyPatientName,
  resolveProxyContext,
} from "~/lib/services/proxy-patient.server";
import { scheduleSecondOpinionJob } from "~/lib/services/second-opinion-worker.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/second-opinion";

const logger = /* @__PURE__ */ createLogger(
  "dashboard.managed-patients.$proxyPatientId.second-opinion",
);

type LoaderData = SecondOpinionWorkspaceData & { proxyPatientId: string };
type RouteLoaderContext = {
  cloudflare: {
    env: Env;
  };
};

export const meta: MetaFunction = ({ data, matches }) =>
  pageTitle(
    (data &&
    typeof data === "object" &&
    "metaTitle" in data &&
    typeof data.metaTitle === "string"
      ? data.metaTitle
      : undefined) ??
      getMetaDictionary(matches)?.dashboard?.secondOpinionPage?.metaTitle,
  );

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: LoaderData | undefined,
  ) => {
    const proxyPatientId = loaderData?.proxyPatientId;
    const to = proxyPatientId
      ? href("/dashboard/managed-patients/:proxyPatientId/second-opinion", {
          proxyPatientId,
        })
      : href("/dashboard/support");

    return {
      label: t("dashboard.secondOpinionPage.breadcrumb"),
      to,
    };
  },
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw new Response("forbidden", { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const proxyPatientId = params.proxyPatientId;

  if (!proxyPatientId) {
    throw new Response(uiCopy.common.messages.invalidRequest, { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  const patientId = proxyPatient.id;
  const languageResolution = await resolveEffectiveAiLanguageResolution({
    request,
    user,
  });
  const aiLanguage = languageResolution.language;
  let runtimeEnv: Env | undefined;
  try {
    runtimeEnv = getRuntimeEnv();
  } catch {
    runtimeEnv = undefined;
  }

  const reportPage = getSecondOpinionReportPage(request.url);
  const [reportRows, jobs, hasMismatchReports, hasMismatchJobs] =
    await Promise.all([
      fetchSecondOpinionReports(patientId, {
        language: aiLanguage,
        includeCandidAssessment: true,
        reportPage,
      }),
      fetchSecondOpinionJobs(patientId, {
        language: aiLanguage,
        includeCandidAssessment: true,
      }),
      db
        .select({ one: sql<number>`1` })
        .from(secondOpinionReports)
        .where(
          and(
            eq(secondOpinionReports.patientId, patientId),
            ne(
              sql<string>`coalesce(${secondOpinionReports.language}, ${DEFAULT_LANGUAGE})`,
              aiLanguage,
            ),
          ),
        )
        .limit(1)
        .then((rows) => rows.length > 0),
      db
        .select({ one: sql<number>`1` })
        .from(guidelineJobs)
        .where(
          and(
            eq(guidelineJobs.type, "second-opinion"),
            eq(guidelineJobs.patientId, patientId),
            ne(
              sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
              aiLanguage,
            ),
          ),
        )
        .limit(1)
        .then((rows) => rows.length > 0),
    ]);
  const hasLanguageMismatchData = hasMismatchReports || hasMismatchJobs;

  const reports = reportRows.slice(0, 1);
  const contextHash = reports[0]?.contextHash;
  const [snapshotRows, latestSnapshot, latestReportRows] = await Promise.all([
    contextHash?.trim()
      ? db
          .select({
            inputHash: patientContextSnapshots.inputHash,
            documentCount: patientContextSnapshots.documentCount,
            metadata: patientContextSnapshots.metadata,
          })
          .from(patientContextSnapshots)
          .where(
            and(
              eq(patientContextSnapshots.patientId, patientId),
              eq(patientContextSnapshots.inputHash, contextHash),
            ),
          )
          .orderBy(
            desc(patientContextSnapshots.generatedAt),
            desc(patientContextSnapshots.id),
          )
          .limit(1)
      : Promise.resolve([]),
    getLatestPatientSnapshot(db, patientId),
    reportPage === 0
      ? Promise.resolve(reports)
      : fetchSecondOpinionReports(patientId, {
          language: aiLanguage,
          includeCandidAssessment: true,
          reportPage: 0,
        }),
  ]);

  const snapshotMetaByHash = Object.fromEntries(
    snapshotRows.map((row) => [
      row.inputHash,
      {
        documentCount: row.documentCount,
        dataHash: getSnapshotDataHash(row.metadata ?? null),
      },
    ]),
  );
  const latestSnapshotHash = latestSnapshot?.inputHash ?? null;
  const latestSnapshotDataHash = getSnapshotDataHash(
    latestSnapshot?.metadata ?? null,
  );

  const metaTitle =
    getMergedDictionary(language).dashboard.secondOpinionPage.metaTitle;

  const proxyPatientName = await getProxyPatientName(patientId);

  return data<LoaderData>({
    patient: { name: proxyPatientName },
    reports,
    reportHistory: {
      page: reportPage,
      hasOlder: reportRows.length > 1,
      latestReport: latestReportRows[0] ?? null,
    },
    jobs,
    conditionLabel: getSnapshotConditionLabel(latestSnapshot?.metadata),
    hasLanguageMismatchData,
    metaTitle,
    latestSnapshotHash,
    latestSnapshotDataHash,
    snapshotMetaByHash,
    proxyPatientId,
    analysisReportV2Enabled: isAnalysisReportV2Enabled(
      runtimeEnv ?? {},
      "second_opinion",
    ),
  });
}

export async function action({
  request,
  params,
  context,
}: Route.ActionArgs & { context: RouteLoaderContext }) {
  const { language: uiLanguage } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(uiLanguage);
  const proxyPatientId = params.proxyPatientId;

  if (!proxyPatientId) {
    return data<ActionData>(
      {
        success: false,
        error: uiCopy.common.messages.invalidRequest,
      },
      { status: 400 },
    );
  }

  try {
    const { user } = await requireUser(request);
    if (!isCaregiverRole(user.role)) {
      throw new Response("forbidden", { status: 403 });
    }

    const { proxyPatient, billingUserId } = await resolveProxyContext(
      user.id,
      proxyPatientId,
    );

    let env = context.cloudflare?.env as Env | undefined;
    if (!env) {
      try {
        env = getRuntimeEnv();
      } catch (runtimeError) {
        logger.error(
          "Proxy second opinion action missing env context",
          { hasContext: !!context, hasCloudflare: !!context?.cloudflare },
          runtimeError,
        );
        return data<ActionData>(
          {
            success: false,
            error: "server_configuration_error",
          },
          { status: 500 },
        );
      }
    }

    const languageResolution = await resolveEffectiveAiLanguageResolution({
      request,
      user,
    });
    recordAiLanguageResolution({
      env,
      feature: "second-opinion",
      userRole: user.role,
      resolution: languageResolution,
    });
    const requestLanguage = languageResolution.language;
    const formData = await request.formData();
    const intent = formData.get("intent");
    if (intent !== "second-opinion") {
      return data<ActionData>(
        { success: false, error: "unknown_intent" },
        { status: 400 },
      );
    }

    const guidelineId = parseString(formData.get("guidelineId"));
    if (!guidelineId) {
      return data<ActionData>(
        { success: false, intent, error: "missing_guideline" },
        { status: 400 },
      );
    }

    const contextHash = parseString(formData.get("contextHash"));

    const job = await scheduleSecondOpinionJob(env, {
      patientId: proxyPatient.id,
      guidelineId,
      userId: billingUserId,
      userRole: user.role,
      contextHash: contextHash ?? undefined,
      force: formData.get("force") === "1",
      language: requestLanguage,
    });

    return data<ActionData>({
      success: true,
      intent,
      guidelineId,
      jobId: job.jobId ?? undefined,
      cached: job.cached ?? false,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "condition_confirmation_required"
    )
      return data<ActionData>(
        {
          success: false,
          intent: "second-opinion",
          error: "missing_guideline",
        },
        { status: 409 },
      );

    if (error instanceof Response) {
      throw error;
    }
    if (error instanceof PaymentRequiredError) {
      return data<ActionData>({
        success: false,
        intent: "second-opinion",
        error: "payment_required",
        creditBalance: error.creditBalance,
        freeTrialRemaining: error.freeTrialRemaining,
      });
    }
    logger.error("Proxy second opinion action error", undefined, error);
    return data<ActionData>(
      {
        success: false,
        error: "unexpected_error",
      },
      { status: 500 },
    );
  }
}

function parseString(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export default function ProxySecondOpinionPage() {
  const data = useLoaderData<typeof loader>();
  return (
    <SecondOpinionWorkspace
      data={data}
      presentation={getWorkspacePresentation({
        kind: "proxy",
        patientId: data.proxyPatientId,
      })}
    />
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
