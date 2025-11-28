import { parseWithZod } from "@conform-to/zod";
import { useEffect } from "react";
import { data, href, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { CreatePatientDialog } from "~/components/admin/patients/create-patient-dialog";
import { PatientsTable } from "~/components/admin/patients/patients-table";
import {
  type AdminPatientSummary,
  createAdminPatient,
  deleteAdminPatient,
  listAdminPatients,
} from "~/lib/services/admin-patients.server";
import { adminPatientMutationSchema } from "~/lib/validations/admin-patients";
import { requireUser } from "~/middlewares/auth-guard";
import type { AdminPatientActionResponse } from "~/types/admin-patients";
import type { Route } from "./+types/patients";

export const meta: Route.MetaFunction = () => [{ title: "Admin · Patients" }];

export const handle = {
  breadcrumb: () => ({ label: "Patients", to: href("/admin/patients") }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  if (user.role !== "admin") {
    throw data({ error: "Forbidden" }, { status: 403 });
  }

  const patients = await listAdminPatients();
  return data({ patients });
}

export async function action({ request }: Route.ActionArgs) {
  const { user } = await requireUser(request.headers);
  if (user.role !== "admin") {
    throw data({ error: "Forbidden" }, { status: 403 });
  }

  const formData = await request.formData();
  const submission = parseWithZod(formData, {
    schema: adminPatientMutationSchema,
  });

  if (submission.status !== "success") {
    return data<AdminPatientActionResponse>(
      {
        status: "error",
        message: "Please check the form for errors.",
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
          message: "Patient created.",
          submission: submission.reply({ resetForm: true }),
        });
      }
      case "admin:patient:delete": {
        await deleteAdminPatient(payload.patientId);
        return data<AdminPatientActionResponse>({
          status: "success",
          message: "Patient deleted.",
          submission: submission.reply(),
        });
      }
      default:
        return data<AdminPatientActionResponse>(
          {
            status: "error",
            message: "Unsupported action.",
            submission: submission.reply(),
          },
          { status: 400 },
        );
    }
  } catch (error) {
    console.error("Admin patient action error", error);
    return data<AdminPatientActionResponse>(
      {
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to process that request.",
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
      toast.success(deleteFetcher.data.message ?? "Patient removed.");
      revalidator.revalidate();
    } else if (deleteFetcher.data.status === "error") {
      toast.error(deleteFetcher.data.message ?? "Unable to delete patient.");
    }
  }, [deleteFetcher.state, deleteFetcher.data, revalidator]);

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
          <h1 className="font-semibold text-2xl">Patients</h1>
          <p className="text-muted-foreground text-sm">
            {patients.length} active record
            {patients.length === 1 ? "" : "s"}.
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
