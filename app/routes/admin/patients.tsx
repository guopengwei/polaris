import { parseWithZod } from "@conform-to/zod";
import { useEffect } from "react";
import { data, href, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { CreatePatientDialog } from "~/components/admin/patients/create-patient-dialog";
import { PatientsTable } from "~/components/admin/patients/patients-table";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { formatCountTranslation } from "~/lib/i18n/format";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  type AdminPatientSummary,
  createAdminPatient,
  deleteAdminPatient,
  getAdminPatientErrorStatus,
  isAdminPatientErrorCode,
  listAdminPatients,
} from "~/lib/services/admin-patients.server";
import { createAdminPatientSchemas } from "~/lib/validations/admin-patients";
import { requireUser } from "~/middlewares/auth-guard";
import type { AdminPatientActionResponse } from "~/types/admin-patients";
import type { Route } from "./+types/patients";

export const meta: Route.MetaFunction = ({ matches }) => {
  const t = getMetaDictionary(matches);
  return [{ title: t.admin.nav.patients }];
};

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

export async function action({ request }: Route.ActionArgs) {
  const { user } = await requireUser(request);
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
        await deleteAdminPatient(payload.patientId);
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

    console.error("Admin patient action error", error);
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
  const t = useTranslations().admin.patients;
  const revalidator = useRevalidator();
  const createFetcher = useFetcher<AdminPatientActionResponse>({
    key: "admin-patient-create",
  });
  const deleteFetcher = useFetcher<AdminPatientActionResponse>({
    key: "admin-patient-delete",
  });

  useEffect(() => {
    if (deleteFetcher.state !== "idle" || !deleteFetcher.data) {
      return;
    }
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-semibold text-2xl">{t.pageTitle}</h1>
          <p className="text-muted-foreground text-sm">
            {formatCountTranslation(t.activeRecordsTemplate, patients.length)}
          </p>
        </div>
        <CreatePatientDialog
          fetcher={createFetcher}
          onSuccess={() => revalidator.revalidate()}
        />
      </header>
      <PatientsTable data={patients} onDelete={handleDelete} />
    </div>
  );
}
