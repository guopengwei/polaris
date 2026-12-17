import { parseWithZod } from "@conform-to/zod/v3";
import { useEffect, useRef } from "react";
import { data, href, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { CreatePatientDialog } from "~/components/admin/patients/create-patient-dialog";
import { PatientsTable } from "~/components/admin/patients/patients-table";
import { PageHeader } from "~/components/layout/page-header";
import { Card, CardContent } from "~/components/ui/card";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatCountTranslation } from "~/lib/i18n/format";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  type AdminPatientSummary,
  createAdminPatient,
  deleteAdminPatient,
  getAdminPatientErrorStatus,
  isAdminPatientErrorCode,
  listAdminPatients,
} from "~/lib/services/admin-patients.server";
import { createAdminPatientSchemas } from "~/lib/validations/admin-patients";
import { ensureFreshSession, requireUser } from "~/middlewares/auth-guard";
import type { AdminPatientActionResponse } from "~/types/admin-patients";
import type { Route } from "./+types/patients";

const logger = /* @__PURE__ */ createLogger("admin.patients");

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.admin?.nav?.patients);

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.nav.patients"),
    to: href("/admin/patients"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const patients = await listAdminPatients();
  return data({ patients });
}

export async function action({ request, context }: Route.ActionArgs) {
  const { user } = await ensureFreshSession(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const adminPatientMutationSchema =
    createAdminPatientSchemas(uiCopy).adminPatientMutationSchema;

  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: adminPatientMutationSchema,
  });

  if (submission.status !== "success") {
    return data<AdminPatientActionResponse>(
      {
        status: "error",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  const payload = submission.value;

  try {
    switch (payload.intent) {
      case "admin:patient:create": {
        const { ...values } = payload;
        await createAdminPatient(values);
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply({ resetForm: true }),
        });
      }
      case "admin:patient:delete": {
        await deleteAdminPatient(payload.patientId, context.cloudflare.env);
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      default:
        return data<AdminPatientActionResponse>(
          {
            status: "error",
            submission: submission.reply(),
          },
          { status: 400 },
        );
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "patient-delete-requires-retention-review"
    ) {
      return data<AdminPatientActionResponse>(
        {
          status: "error",
          message:
            uiCopy.dashboard.settings.pages.account.errors
              .deletionRequiresReview,
          submission: submission.reply(),
        },
        { status: 409 },
      );
    }
    if (error instanceof Error && isAdminPatientErrorCode(error.message)) {
      const code = error.message;
      return data<AdminPatientActionResponse>(
        {
          status: "error",
          message: uiCopy.admin.patients.apiErrors[code],
          submission: submission.reply(),
        },
        { status: getAdminPatientErrorStatus(code) },
      );
    }

    logger.error("Admin patient action error", undefined, error);
    return data<AdminPatientActionResponse>(
      {
        status: "error",
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function AdminPatientsRoute({
  loaderData,
}: Route.ComponentProps) {
  const { patients } = loaderData;
  const { language } = useI18n();
  const t = useTranslations().admin.patients;
  const revalidator = useRevalidator();
  const createFetcher = useFetcher<AdminPatientActionResponse>({
    key: "admin-patient-create",
  });
  const deleteFetcher = useFetcher<AdminPatientActionResponse>({
    key: "admin-patient-delete",
  });
  const lastDeleteDataRef = useRef(deleteFetcher.data);

  useEffect(() => {
    if (deleteFetcher.state !== "idle" || !deleteFetcher.data) {
      return;
    }

    if (deleteFetcher.data === lastDeleteDataRef.current) {
      return;
    }
    lastDeleteDataRef.current = deleteFetcher.data;

    if (deleteFetcher.data.status === "success") {
      toast.success(deleteFetcher.data.message ?? t.toasts.deleted);
      revalidator.revalidate();
    } else if (deleteFetcher.data.status === "error") {
      toast.error(deleteFetcher.data.message ?? t.toasts.deleteFailed);
    }
  }, [
    deleteFetcher.state,
    deleteFetcher.data,
    revalidator,
    t.toasts.deleted,
    t.toasts.deleteFailed,
  ]);

  const handleDelete = (patient: AdminPatientSummary) => {
    const formData = new FormData();
    formData.append("intent", "admin:patient:delete");
    formData.append("patientId", patient.id);
    deleteFetcher.submit(formData, { method: "post" });
  };

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        size="lg"
        title={t.pageTitle}
        description={formatCountTranslation(
          t.activeRecordsTemplate,
          patients.length,
          language,
        )}
        actionsClassName="w-full sm:w-auto"
        actions={
          <CreatePatientDialog
            fetcher={createFetcher}
            triggerClassName="w-full sm:w-auto"
          />
        }
      />
      <Card className="border-border/60 py-0 shadow-sm md:py-0">
        <CardContent className="p-4 sm:p-5">
          <PatientsTable data={patients} onDelete={handleDelete} />
        </CardContent>
      </Card>
    </div>
  );
}
