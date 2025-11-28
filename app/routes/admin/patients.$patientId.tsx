import { parseWithZod } from "@conform-to/zod";
import { formatDistanceToNowStrict } from "date-fns";
import { useEffect } from "react";
import { data, href, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { AddSupportDialog } from "~/components/admin/patients/add-support-dialog";
import { EditPatientDialog } from "~/components/admin/patients/edit-patient-dialog";
import { EditSupportDialog } from "~/components/admin/patients/edit-support-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { buttonVariants } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import {
  type AdminPatientDetail,
  type AdminSupportConnection,
  addSupportConnection,
  deleteAdminPatient,
  getAdminPatient,
  removeSupportConnection,
  updateAdminPatient,
  updateSupportConnection,
} from "~/lib/services/admin-patients.server";
import { adminPatientMutationSchema } from "~/lib/validations/admin-patients";
import { requireUser } from "~/middlewares/auth-guard";
import type { AdminPatientActionResponse } from "~/types/admin-patients";
import type { Route } from "./+types/patients.\$patientId";

export const meta: Route.MetaFunction = ({ data }) => {
  if (!data?.patient) {
    return [{ title: "Patient · Admin" }];
  }
  return [{ title: `${data.patient.name} · Patients · Admin` }];
};

export const handle = {
  breadcrumb: (
    _t: (key: string) => string,
    data?: { patient?: AdminPatientDetail },
  ) => [
    { label: "Patients", to: href("/admin/patients") },
    { label: data?.patient?.name ?? "Patient" },
  ],
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  if (user.role !== "admin") {
    throw data({ error: "Forbidden" }, { status: 403 });
  }

  const patientId = params.patientId;
  if (!patientId) {
    throw data({ error: "Missing patient id" }, { status: 400 });
  }

  const patient = await getAdminPatient(patientId);
  if (!patient) {
    throw data({ error: "Patient not found" }, { status: 404 });
  }

  return data({ patient });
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
        message: "Please fix the highlighted fields.",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  const payload = submission.value;

  try {
    switch (payload.intent) {
      case "admin:patient:update": {
        await updateAdminPatient(payload);
        return data<AdminPatientActionResponse>({
          status: "success",
          message: "Patient updated.",
          submission: submission.reply(),
        });
      }
      case "admin:patient.support:add": {
        await addSupportConnection({ ...payload, actorId: user.id });
        return data<AdminPatientActionResponse>({
          status: "success",
          message: "Support member added.",
          submission: submission.reply({ resetForm: true }),
        });
      }
      case "admin:patient.support:update": {
        await updateSupportConnection(payload);
        return data<AdminPatientActionResponse>({
          status: "success",
          message: "Support member updated.",
          submission: submission.reply(),
        });
      }
      case "admin:patient.support:remove": {
        await removeSupportConnection(payload);
        return data<AdminPatientActionResponse>({
          status: "success",
          message: "Support member removed.",
          submission: submission.reply(),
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
    console.error("Admin patient detail action error", error);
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

export default function AdminPatientDetailRoute({
  loaderData,
}: Route.ComponentProps) {
  const { patient } = loaderData;
  const revalidator = useRevalidator();
  const deleteFetcher = useFetcher<AdminPatientActionResponse>({
    key: `patient-delete-${patient.id}`,
  });

  useEffect(() => {
    if (deleteFetcher.state !== "idle" || !deleteFetcher.data) {
      return;
    }
    if (deleteFetcher.data.status === "success") {
      toast.success(deleteFetcher.data.message ?? "Patient deleted.");
      window.location.assign("/admin/patients");
    } else if (deleteFetcher.data.status === "error") {
      toast.error(deleteFetcher.data.message ?? "Unable to delete patient.");
    }
  }, [deleteFetcher.state, deleteFetcher.data]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle className="text-2xl">{patient.name}</CardTitle>
            <CardDescription>{patient.email}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">
              Joined {formatRelative(patient.createdAt)}
            </Badge>
            <EditPatientDialog
              patient={patient}
              onSuccess={() => revalidator.revalidate()}
            />
            <AlertDialog>
              <AlertDialogTrigger
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Delete
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete patient record?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently removes the patient, their documents, and
                    support connections.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className={buttonVariants({ variant: "destructive" })}
                    onClick={() => {
                      const formData = new FormData();
                      formData.append("intent", "admin:patient:delete");
                      formData.append("patientId", patient.id);
                      deleteFetcher.submit(formData, { method: "post" });
                    }}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <ProfileField
            label="Preferred name"
            value={patient.profile.preferredName}
          />
          <ProfileField
            label="Preferred language"
            value={patient.profile.preferredLanguage}
          />
          <ProfileField
            label="Primary diagnosis"
            value={patient.profile.primaryDiagnosis}
          />
          <ProfileField
            label="Diagnosis stage"
            value={patient.profile.diagnosisStage}
          />
          <ProfileField
            label="Care facility"
            value={patient.profile.careFacility}
          />
          <ProfileField
            label="Oncology lead"
            value={patient.profile.oncologyLead}
          />
          <ProfileField
            label="Date of birth"
            value={patient.profile.dateOfBirth}
            formatter={(value) =>
              value ? new Date(value).toLocaleDateString() : null
            }
          />
        </CardContent>
        <CardFooter>
          <div className="text-muted-foreground text-sm">
            Last updated {formatRelative(patient.updatedAt)}
          </div>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle>Support team</CardTitle>
            <CardDescription>
              Manage caregiver access and invitations.
            </CardDescription>
          </div>
          <AddSupportDialog
            patientId={patient.id}
            onSuccess={() => revalidator.revalidate()}
          />
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap gap-3 text-sm">
            <Badge variant="secondary">
              Active: {patient.supportTeam.active}
            </Badge>
            <Badge variant="outline">
              Pending: {patient.supportTeam.pending}
            </Badge>
          </div>
          {patient.supportTeamConnections.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No support members yet.
            </p>
          ) : (
            <SupportConnectionsTable
              patientId={patient.id}
              connections={patient.supportTeamConnections}
              onChange={() => revalidator.revalidate()}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ProfileField({
  label,
  value,
  formatter,
}: {
  label: string;
  value: string | null;
  formatter?: (value: string | null) => string | null;
}) {
  const display = formatter ? formatter(value) : value;
  return (
    <div>
      <p className="text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </p>
      <p className="font-medium text-sm">
        {display && display.length > 0 ? display : "—"}
      </p>
    </div>
  );
}

function SupportConnectionsTable({
  patientId,
  connections,
  onChange,
}: {
  patientId: string;
  connections: AdminSupportConnection[];
  onChange: () => void;
}) {
  const removeFetcher = useFetcher<AdminPatientActionResponse>();

  useEffect(() => {
    if (removeFetcher.state !== "idle" || !removeFetcher.data) {
      return;
    }
    if (removeFetcher.data.status === "success") {
      toast.success(removeFetcher.data.message ?? "Support member removed.");
      onChange();
    } else if (removeFetcher.data.status === "error") {
      toast.error(removeFetcher.data.message ?? "Unable to remove member.");
    }
  }, [removeFetcher.state, removeFetcher.data, onChange]);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Support member</TableHead>
          <TableHead>Relationship</TableHead>
          <TableHead>Permissions</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Invited</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {connections.map((connection) => (
          <TableRow key={connection.id}>
            <TableCell>
              <div className="flex flex-col gap-1">
                <span className="font-medium text-sm">
                  {connection.caregiverName ?? "Support member"}
                </span>
                <span className="text-muted-foreground text-xs">
                  {connection.caregiverEmail}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-sm">
              {connection.relationship ?? "—"}
            </TableCell>
            <TableCell>
              <Badge variant="secondary" className="capitalize">
                {connection.accessLevel === "edit" ? "Can manage" : "View only"}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge
                variant={
                  connection.status === "accepted"
                    ? "secondary"
                    : connection.status === "pending"
                      ? "outline"
                      : "destructive"
                }
                className="capitalize"
              >
                {connection.status}
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground text-sm">
              {connection.invitedAt
                ? formatRelative(connection.invitedAt)
                : "—"}
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-2">
                <EditSupportDialog
                  patientId={patientId}
                  connection={connection}
                  onSuccess={onChange}
                />
                <AlertDialog>
                  <AlertDialogTrigger
                    className={buttonVariants({
                      variant: "ghost",
                      size: "sm",
                    })}
                  >
                    Remove
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Remove support member?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        They will immediately lose access to this patient.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className={buttonVariants({ variant: "destructive" })}
                        onClick={() => {
                          const formData = new FormData();
                          formData.append(
                            "intent",
                            "admin:patient.support:remove",
                          );
                          formData.append("patientId", patientId);
                          formData.append("relationshipId", connection.id);
                          removeFetcher.submit(formData, { method: "post" });
                        }}
                      >
                        Remove
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function formatRelative(value: Date) {
  try {
    return formatDistanceToNowStrict(value, { addSuffix: true });
  } catch {
    return "—";
  }
}
