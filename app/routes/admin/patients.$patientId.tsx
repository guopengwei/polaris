import { parseWithZod } from "@conform-to/zod";
import {
  ActivityIcon,
  CalendarIcon,
  GlobeIcon,
  LayersIcon,
  MailIcon,
  MapPinIcon,
  StethoscopeIcon,
  Trash2Icon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { type ComponentType, useEffect } from "react";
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
import { Button, buttonVariants } from "~/components/ui/button";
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
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <Card className="lg:w-1/3">
          <CardHeader>
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <UserIcon className="h-10 w-10 text-primary" />
              </div>
              <div>
                <CardTitle className="text-2xl">{patient.name}</CardTitle>
                <CardDescription className="flex items-center justify-center gap-1">
                  <MailIcon className="h-3 w-3" />
                  {patient.email}
                </CardDescription>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Badge variant="outline">Joined {joinedRelative}</Badge>
                <EditPatientDialog
                  patient={patient}
                  onSuccess={() => revalidator.revalidate()}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 border-t pt-4">
            <ProfileField
              label={patientsT.create.preferredName}
              value={patient.profile.preferredName}
              icon={UserIcon}
            />
            <ProfileField
              label={patientsT.create.preferredLanguage}
              value={patient.profile.preferredLanguage}
              icon={GlobeIcon}
            />
            <ProfileField
              label={patientsT.create.dateOfBirth}
              value={patient.profile.dateOfBirth}
              icon={CalendarIcon}
              formatter={(value) =>
                value ? new Date(value).toLocaleDateString() : null
              }
            />
            <div className="pt-4">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-destructive hover:text-destructive"
                  >
                    <Trash2Icon className="mr-2 h-4 w-4" />
                    Delete Patient Record
                  </Button>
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
            </div>
          </CardContent>
          <CardFooter className="justify-center border-t pt-4">
            <div className="text-muted-foreground text-xs italic">
              {formatTranslation(patientsT.detail.lastUpdatedTemplate, {
                relative: updatedRelative,
              })}
            </div>
          </CardFooter>
        </Card>

        <div className="flex-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <StethoscopeIcon className="h-5 w-5 text-muted-foreground" />
                Clinical Information
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <ProfileField
                label={patientsT.create.primaryDiagnosis}
                value={patient.profile.primaryDiagnosis}
                icon={ActivityIcon}
              />
              <ProfileField
                label={patientsT.create.diagnosisStage}
                value={patient.profile.diagnosisStage}
                icon={LayersIcon}
              />
              <ProfileField
                label={patientsT.create.careFacility}
                value={patient.profile.careFacility}
                icon={MapPinIcon}
              />
              <ProfileField
                label={patientsT.create.oncologyLead}
                value={patient.profile.oncologyLead}
                icon={UserIcon}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  <UsersIcon className="h-5 w-5 text-muted-foreground" />
                  {patientsT.table.columns.supportTeam}
                </CardTitle>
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
              <div className="mb-4 flex flex-wrap gap-2">
                <Badge variant="secondary" className="font-normal">
                  {formatTranslation(
                    patientsT.table.supportTeam.activeTemplate,
                    {
                      count: patient.supportTeam.active,
                    },
                  )}
                </Badge>
                <Badge variant="outline" className="font-normal">
                  {formatTranslation(
                    patientsT.table.supportTeam.pendingTemplate,
                    {
                      count: patient.supportTeam.pending,
                    },
                  )}
                </Badge>
              </div>
              {patient.supportTeamConnections.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <UsersIcon className="h-10 w-10 text-muted-foreground/20" />
                  <p className="mt-2 text-muted-foreground text-sm">
                    {patientsT.detail.supportTeamEmpty}
                  </p>
                </div>
              ) : (
                <div className="rounded-md border">
                  <SupportConnectionsTable
                    patientId={patient.id}
                    connections={patient.supportTeamConnections}
                    onChange={() => revalidator.revalidate()}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ProfileField({
  label,
  value,
  icon: Icon,
  formatter,
}: {
  label: string;
  value: string | null;
  icon?: ComponentType<{ className?: string }>;
  formatter?: (value: string | null) => string | null;
}) {
  const notAvailableLabel = useTranslations().admin.patients.table.notAvailable;
  const display = formatter ? formatter(value) : value;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        <p className="font-bold text-[10px] uppercase tracking-wider">
          {label}
        </p>
      </div>
      <p className="pl-5.5 font-medium text-sm">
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
          <TableHead className="text-right">
            {t.support.table.headers.actions}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {connections.map((connection) => (
          <TableRow key={connection.id}>
            <TableCell>
              <div className="flex flex-col">
                <span className="font-medium text-sm">
                  {connection.caregiverName ??
                    t.support.table.fallbackSupportMember}
                </span>
                <span className="text-muted-foreground text-xs">
                  {connection.caregiverEmail}
                </span>
                <span className="mt-1 text-[10px] text-muted-foreground">
                  Invited{" "}
                  {formatRelativeTime(connection.invitedAt) ||
                    t.table.notAvailable}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-sm">
              {connection.relationship ?? t.table.notAvailable}
            </TableCell>
            <TableCell>
              <Badge variant="secondary" className="text-[10px] capitalize">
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
                className="text-[10px] capitalize"
              >
                {connection.status === "accepted"
                  ? t.support.add.statuses.accepted
                  : connection.status === "pending"
                    ? t.support.add.statuses.pending
                    : t.support.add.statuses.revoked}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-1">
                <EditSupportDialog
                  patientId={patientId}
                  connection={connection}
                  onSuccess={onChange}
                />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                    >
                      <Trash2Icon className="h-4 w-4" />
                      <span className="sr-only">{commonT.actions.remove}</span>
                    </Button>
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
