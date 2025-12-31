import { parseWithZod } from "@conform-to/zod";
import { useEffect } from "react";
import { data, href, useFetcher, useRevalidator } from "react-router";
import { toast } from "sonner";
import { AddSupportDialog } from "~/components/admin/patients/add-support-dialog";
import { EditPatientDialog } from "~/components/admin/patients/edit-patient-dialog";
import { EditSupportDialog } from "~/components/admin/patients/edit-support-dialog";
import { PageHeader } from "~/components/layout/page-header";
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
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  type AdminPatientDetail,
  type AdminSupportConnection,
  addSupportConnection,
  deleteAdminPatient,
  getAdminPatient,
  getAdminPatientErrorStatus,
  isAdminPatientErrorCode,
  removeSupportConnection,
  updateAdminPatient,
  updateSupportConnection,
} from "~/lib/services/admin-patients.server";
import { createAdminPatientSchemas } from "~/lib/validations/admin-patients";
import { requireUser } from "~/middlewares/auth-guard";
import type { AdminPatientActionResponse } from "~/types/admin-patients";
import type { Route } from "./+types/patients.\$patientId";

export const meta: Route.MetaFunction = ({ data, matches }) => {
  const patient = data?.patient;
  const dictionary = getMetaDictionary(matches);
  const patientsLabel = dictionary.admin.nav.patients;
  if (!patient) {
    return [{ title: patientsLabel }];
  }
  return [{ title: `${patient.name} · ${patientsLabel}` }];
};

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    data?: { patient?: AdminPatientDetail },
  ) => [
    { label: t("admin.nav.patients"), to: href("/admin/patients") },
    {
      label: data?.patient?.name ?? t("admin.patients.table.columns.patient"),
    },
  ],
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const patientId = params.patientId;
  if (!patientId) {
    throw data({ error: "missing-patient-id" }, { status: 400 });
  }

  const patient = await getAdminPatient(patientId);
  if (!patient) {
    throw data({ error: "patient-not-found" }, { status: 404 });
  }

  return data({ patient });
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
      case "admin:patient:update": {
        await updateAdminPatient(payload);
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      case "admin:patient.support:add": {
        await addSupportConnection({ ...payload, actorId: user.id });
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply({ resetForm: true }),
        });
      }
      case "admin:patient.support:update": {
        await updateSupportConnection(payload);
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      case "admin:patient.support:remove": {
        await removeSupportConnection(payload);
        return data<AdminPatientActionResponse>({
          status: "success",
          submission: submission.reply(),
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

    console.error("Admin patient detail action error", error);
    return data<AdminPatientActionResponse>(
      {
        status: "error",
        submission: submission.reply(),
      },
      { status: 500 },
    );
  }
}

export default function AdminPatientDetailRoute({
  loaderData,
}: Route.ComponentProps) {
  const t = useTranslations();
  const patientsT = t.admin.patients;
  const commonT = t.common;
  const { patient } = loaderData;
  const revalidator = useRevalidator();
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const deleteFetcher = useFetcher<AdminPatientActionResponse>({
    key: `patient-delete-${patient.id}`,
  });

  const joinedRelative =
    formatRelativeTime(patient.createdAt) || patientsT.table.notAvailable;
  const updatedRelative =
    formatRelativeTime(patient.updatedAt) || patientsT.table.notAvailable;

  useEffect(() => {
    if (deleteFetcher.state !== "idle" || !deleteFetcher.data) {
      return;
    }
    if (deleteFetcher.data.status === "success") {
      toast.success(deleteFetcher.data.message ?? patientsT.toasts.deleted);
      window.location.assign("/admin/patients");
    } else if (deleteFetcher.data.status === "error") {
      toast.error(deleteFetcher.data.message ?? patientsT.toasts.deleteFailed);
    }
  }, [
    deleteFetcher.state,
    deleteFetcher.data,
    patientsT.toasts.deleted,
    patientsT.toasts.deleteFailed,
  ]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <PageHeader
            size="lg"
            title={patient.name}
            description={patient.email}
            actions={
              <>
                <Badge variant="outline">
                  {formatTranslation(patientsT.detail.joinedTemplate, {
                    relative: joinedRelative,
                  })}
                </Badge>
                <EditPatientDialog
                  patient={patient}
                  onSuccess={() => revalidator.revalidate()}
                />
                <AlertDialog>
                  <AlertDialogTrigger
                    className={buttonVariants({
                      variant: "ghost",
                      size: "sm",
                    })}
                  >
                    {commonT.actions.delete}
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        {patientsT.table.deleteDialog.title}
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {patientsT.table.deleteDialog.description}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>
                        {patientsT.table.deleteDialog.cancel}
                      </AlertDialogCancel>
                      <AlertDialogAction
                        className={buttonVariants({ variant: "destructive" })}
                        onClick={() => {
                          const formData = new FormData();
                          formData.append("intent", "admin:patient:delete");
                          formData.append("patientId", patient.id);
                          deleteFetcher.submit(formData, { method: "post" });
                        }}
                      >
                        {patientsT.table.deleteDialog.confirm}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            }
          />
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <ProfileField
            label={patientsT.create.preferredName}
            value={patient.profile.preferredName}
          />
          <ProfileField
            label={patientsT.create.preferredLanguage}
            value={patient.profile.preferredLanguage}
          />
          <ProfileField
            label={patientsT.create.primaryDiagnosis}
            value={patient.profile.primaryDiagnosis}
          />
          <ProfileField
            label={patientsT.create.diagnosisStage}
            value={patient.profile.diagnosisStage}
          />
          <ProfileField
            label={patientsT.create.careFacility}
            value={patient.profile.careFacility}
          />
          <ProfileField
            label={patientsT.create.oncologyLead}
            value={patient.profile.oncologyLead}
          />
          <ProfileField
            label={patientsT.create.dateOfBirth}
            value={patient.profile.dateOfBirth}
            formatter={(value) =>
              value ? new Date(value).toLocaleDateString() : null
            }
          />
        </CardContent>
        <CardFooter>
          <div className="text-muted-foreground text-sm">
            {formatTranslation(patientsT.detail.lastUpdatedTemplate, {
              relative: updatedRelative,
            })}
          </div>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle>{patientsT.table.columns.supportTeam}</CardTitle>
            <CardDescription>
              {patientsT.detail.supportTeamDescription}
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
              {formatTranslation(patientsT.table.supportTeam.activeTemplate, {
                count: patient.supportTeam.active,
              })}
            </Badge>
            <Badge variant="outline">
              {formatTranslation(patientsT.table.supportTeam.pendingTemplate, {
                count: patient.supportTeam.pending,
              })}
            </Badge>
          </div>
          {patient.supportTeamConnections.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {patientsT.detail.supportTeamEmpty}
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
  const notAvailableLabel = useTranslations().admin.patients.table.notAvailable;
  const display = formatter ? formatter(value) : value;

  return (
    <div>
      <p className="text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </p>
      <p className="font-medium text-sm">
        {display && display.length > 0 ? display : notAvailableLabel}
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
  const translations = useTranslations();
  const t = translations.admin.patients;
  const commonT = translations.common;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const removeFetcher = useFetcher<AdminPatientActionResponse>();

  useEffect(() => {
    if (removeFetcher.state !== "idle" || !removeFetcher.data) {
      return;
    }
    if (removeFetcher.data.status === "success") {
      toast.success(removeFetcher.data.message ?? t.support.toasts.removed);
      onChange();
    } else if (removeFetcher.data.status === "error") {
      toast.error(removeFetcher.data.message ?? t.support.toasts.removeFailed);
    }
  }, [
    removeFetcher.state,
    removeFetcher.data,
    onChange,
    t.support.toasts.removed,
    t.support.toasts.removeFailed,
  ]);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t.support.table.headers.supportMember}</TableHead>
          <TableHead>{t.support.table.headers.relationship}</TableHead>
          <TableHead>{t.support.table.headers.permissions}</TableHead>
          <TableHead>{t.support.table.headers.status}</TableHead>
          <TableHead>{t.support.table.headers.invited}</TableHead>
          <TableHead className="text-right">
            {t.support.table.headers.actions}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {connections.map((connection) => (
          <TableRow key={connection.id}>
            <TableCell>
              <div className="flex flex-col gap-1">
                <span className="font-medium text-sm">
                  {connection.caregiverName ??
                    t.support.table.fallbackSupportMember}
                </span>
                <span className="text-muted-foreground text-xs">
                  {connection.caregiverEmail}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-sm">
              {connection.relationship ?? t.table.notAvailable}
            </TableCell>
            <TableCell>
              <Badge variant="secondary" className="capitalize">
                {connection.accessLevel === "edit"
                  ? t.support.add.accessLevels.edit
                  : t.support.add.accessLevels.view}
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
                {connection.status === "accepted"
                  ? t.support.add.statuses.accepted
                  : connection.status === "pending"
                    ? t.support.add.statuses.pending
                    : t.support.add.statuses.revoked}
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground text-sm">
              {formatRelativeTime(connection.invitedAt) || t.table.notAvailable}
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
                    {commonT.actions.remove}
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        {t.support.removeDialog.title}
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {t.support.removeDialog.description}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>
                        {commonT.actions.cancel}
                      </AlertDialogCancel>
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
                        {commonT.actions.remove}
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
