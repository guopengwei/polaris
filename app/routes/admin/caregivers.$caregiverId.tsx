import { parseWithZod } from "@conform-to/zod/v3";
import {
  ActivityIcon,
  MailIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { type ComponentType, useEffect, useRef } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  Link,
  useFetcher,
  useLoaderData,
  useRevalidator,
} from "react-router";
import { toast } from "sonner";
import { AddPatientDialog } from "~/components/admin/caregivers/add-patient-dialog";
import { EditCaregiverDialog } from "~/components/admin/caregivers/edit-caregiver-dialog";
import { EditPatientConnectionDialog } from "~/components/admin/caregivers/edit-patient-connection-dialog";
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
import { useIsMobile } from "~/hooks/use-mobile";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { createLogger } from "~/lib/observability/logger";
import {
  type AdminCaregiverConnection,
  type AdminCaregiverDetail,
  addCaregiverConnection,
  deleteAdminCaregiver,
  getAdminCaregiver,
  getAdminCaregiverErrorStatus,
  isAdminCaregiverErrorCode,
  removeCaregiverConnection,
  updateAdminCaregiver,
  updateCaregiverConnection,
} from "~/lib/services/admin-caregivers.server";
import { formatDate } from "~/lib/utils";
import { createAdminCaregiverSchemas } from "~/lib/validations/admin-caregivers";
import { ensureFreshSession, requireUser } from "~/middlewares/auth-guard";
import type { AdminCaregiverActionResponse } from "~/types/admin-caregivers";

const logger = /* @__PURE__ */ createLogger("admin.caregivers.$caregiverId");

type LoaderData = {
  caregiver: AdminCaregiverDetail;
};

export const meta: MetaFunction<typeof loader> = ({ data, matches }) => {
  const caregiver = data?.caregiver;
  const caregiversLabel = getMetaDictionary(matches)?.admin?.nav?.caregivers;
  if (typeof caregiversLabel !== "string") return pageTitle();
  if (!caregiver) {
    return [{ title: caregiversLabel }];
  }
  return [{ title: `${caregiver.name} · ${caregiversLabel}` }];
};

export const handle = {
  breadcrumb: (t: (key: string) => string, data?: LoaderData) => [
    { label: t("admin.nav.caregivers"), to: "/admin/caregivers" },
    {
      label:
        data?.caregiver?.name ?? t("admin.caregivers.table.columns.caregiver"),
    },
  ],
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const caregiverId = params.caregiverId;
  if (!caregiverId) {
    throw data({ error: "missing-caregiver-id" }, { status: 400 });
  }

  const caregiver = await getAdminCaregiver(caregiverId);
  if (!caregiver) {
    throw data({ error: "caregiver-not-found" }, { status: 404 });
  }

  return data<LoaderData>({ caregiver });
}

export async function action({ request, context }: ActionFunctionArgs) {
  const { user } = await ensureFreshSession(request);
  if (user.role !== "admin") {
    throw data({ error: "forbidden" }, { status: 403 });
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const schema =
    createAdminCaregiverSchemas(uiCopy).adminCaregiverMutationSchema;

  const formData = await request.formData();
  const submission = parseWithZod(formData, { schema });

  if (submission.status !== "success") {
    return data<AdminCaregiverActionResponse>(
      { status: "error", submission: submission.reply() },
      { status: 400 },
    );
  }

  const payload = submission.value;

  try {
    switch (payload.intent) {
      case "admin:caregiver:update": {
        await updateAdminCaregiver({
          ...payload,
          adminId: user.id,
        });
        return data<AdminCaregiverActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      case "admin:caregiver.patient:add": {
        await addCaregiverConnection({ ...payload, actorId: user.id });
        return data<AdminCaregiverActionResponse>({
          status: "success",
          submission: submission.reply({ resetForm: true }),
        });
      }
      case "admin:caregiver.patient:update": {
        await updateCaregiverConnection(payload);
        return data<AdminCaregiverActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      case "admin:caregiver.patient:remove": {
        await removeCaregiverConnection(payload);
        return data<AdminCaregiverActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      case "admin:caregiver:delete": {
        await deleteAdminCaregiver(payload.caregiverId, context.cloudflare.env);
        return data<AdminCaregiverActionResponse>({
          status: "success",
          submission: submission.reply(),
        });
      }
      default:
        return data<AdminCaregiverActionResponse>(
          { status: "error", submission: submission.reply() },
          { status: 400 },
        );
    }
  } catch (error) {
    if (error instanceof Error && isAdminCaregiverErrorCode(error.message)) {
      const code = error.message;
      return data<AdminCaregiverActionResponse>(
        {
          status: "error",
          message: uiCopy.admin.caregivers.apiErrors[code],
          submission: submission.reply(),
        },
        { status: getAdminCaregiverErrorStatus(code) },
      );
    }

    logger.error("Admin caregiver detail action error", undefined, error);
    return data<AdminCaregiverActionResponse>(
      { status: "error", submission: submission.reply() },
      { status: 500 },
    );
  }
}

export default function AdminCaregiverDetailRoute() {
  const { caregiver } = useLoaderData<LoaderData>();
  const translations = useTranslations();
  const { language } = useI18n();
  const t = translations.admin.caregivers;
  const isMobile = useIsMobile();
  const revalidator = useRevalidator();
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });

  const deleteFetcher = useFetcher<AdminCaregiverActionResponse>({
    key: `caregiver-delete-${caregiver.id}`,
  });
  const lastDeleteDataRef = useRef(deleteFetcher.data);

  const joinedRelative =
    formatRelativeTime(caregiver.createdAt) || t.table.notAvailable;
  const updatedRelative =
    formatRelativeTime(caregiver.updatedAt) || t.table.notAvailable;
  const professionalGrantedAtLabel = caregiver.professionalGrantedAt
    ? formatDate(caregiver.professionalGrantedAt, "MMM d, yyyy", language)
    : null;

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
      window.location.assign("/admin/caregivers");
    } else if (deleteFetcher.data.status === "error") {
      toast.error(deleteFetcher.data.message ?? t.toasts.deleteFailed);
    }
  }, [
    deleteFetcher.state,
    deleteFetcher.data,
    t.toasts.deleted,
    t.toasts.deleteFailed,
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <Card className="border-border/60 shadow-sm lg:w-1/3">
          <CardHeader>
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                <UserIcon className="h-10 w-10 text-primary" />
              </div>
              <div>
                <CardTitle className="text-2xl">{caregiver.name}</CardTitle>
                <CardDescription className="flex items-center justify-center gap-1">
                  <MailIcon className="h-3 w-3" />
                  {caregiver.email}
                </CardDescription>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Badge variant="outline" className="h-6 px-2 text-[11px]">
                  {formatTranslation(t.detail.joinedTemplate, {
                    relative: joinedRelative,
                  })}
                </Badge>
                <EditCaregiverDialog
                  caregiver={caregiver}
                  onSuccess={() => revalidator.revalidate()}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 border-t pt-4">
            <ProfileField
              label={t.detail.roleLabel}
              value={translations.common.roles[caregiver.role]}
              icon={ShieldCheckIcon}
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-muted-foreground">
                <ShieldCheckIcon className="h-3.5 w-3.5" />
                <p className="font-bold text-[10px] uppercase tracking-wider">
                  {t.detail.professionalLabel}
                </p>
              </div>
              <div className="pl-5.5 text-sm">
                {caregiver.isProfessional ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-amber-100 text-amber-800">
                      {t.professionalBadge}
                    </Badge>
                    {caregiver.professionalGrantedByName &&
                    professionalGrantedAtLabel ? (
                      <span className="text-muted-foreground">
                        {formatTranslation(
                          t.detail.professionalGrantedByTemplate,
                          {
                            name: caregiver.professionalGrantedByName,
                            date: professionalGrantedAtLabel,
                          },
                        )}
                      </span>
                    ) : null}
                  </div>
                ) : (
                  <span className="text-muted-foreground">
                    {t.notProfessional}
                  </span>
                )}
              </div>
            </div>
            <ProfileField
              label={t.detail.statusLabel}
              value={
                caregiver.banned ? t.detail.statusBanned : t.detail.statusActive
              }
              icon={ActivityIcon}
              statusVariant={caregiver.banned ? "destructive" : "success"}
            />
            <div className="pt-4">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 w-full px-4 text-destructive hover:text-destructive md:min-h-9 md:px-3"
                  >
                    <Trash2Icon className="mr-2 h-4 w-4" />
                    {t.detail.deleteAccount}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t.table.deleteDialog.title}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t.table.deleteDialog.description}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>
                      {t.table.deleteDialog.cancel}
                    </AlertDialogCancel>
                    <AlertDialogAction
                      className={buttonVariants({ variant: "destructive" })}
                      onClick={() => {
                        const formData = new FormData();
                        formData.append("intent", "admin:caregiver:delete");
                        formData.append("caregiverId", caregiver.id);
                        deleteFetcher.submit(formData, { method: "post" });
                      }}
                    >
                      {t.table.deleteDialog.confirm}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardContent>
          <CardFooter className="justify-center border-t pt-4">
            <div className="text-muted-foreground text-xs italic">
              {formatTranslation(t.detail.lastUpdatedTemplate, {
                relative: updatedRelative,
              })}
            </div>
          </CardFooter>
        </Card>

        <div className="flex-1 space-y-6">
          <Card className="border-border/60 shadow-sm">
            <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  <UsersIcon className="h-5 w-5 text-muted-foreground" />
                  {t.table.columns.patients}
                </CardTitle>
                <CardDescription>
                  {t.detail.patientsDescription}
                </CardDescription>
              </div>
              <AddPatientDialog
                caregiverId={caregiver.id}
                onSuccess={() => revalidator.revalidate()}
                triggerClassName="w-full sm:w-auto"
              />
            </CardHeader>
            <CardContent>
              <div className="mb-4 flex flex-wrap gap-2">
                <Badge variant="secondary" className="h-6 px-2 text-[11px]">
                  {formatTranslation(t.table.patients.activeTemplate, {
                    count: caregiver.patients.active,
                  })}
                </Badge>
                <Badge variant="outline" className="h-6 px-2 text-[11px]">
                  {formatTranslation(t.table.patients.pendingTemplate, {
                    count: caregiver.patients.pending,
                  })}
                </Badge>
              </div>
              {caregiver.connections.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <UsersIcon className="h-10 w-10 text-muted-foreground/20" />
                  <p className="mt-2 text-muted-foreground text-sm">
                    {t.detail.patientsEmpty}
                  </p>
                </div>
              ) : isMobile ? (
                <PatientConnectionsTable
                  caregiverId={caregiver.id}
                  connections={caregiver.connections}
                  onChange={() => revalidator.revalidate()}
                  isMobile
                />
              ) : (
                <div className="overflow-hidden rounded-xl border border-border/60">
                  <div className="overflow-x-auto">
                    <PatientConnectionsTable
                      caregiverId={caregiver.id}
                      connections={caregiver.connections}
                      onChange={() => revalidator.revalidate()}
                      isMobile={false}
                    />
                  </div>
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
  statusVariant,
}: {
  label: string;
  value: string | null;
  icon?: ComponentType<{ className?: string }>;
  statusVariant?: "success" | "destructive";
}) {
  const notAvailableLabel =
    useTranslations().admin.caregivers.table.notAvailable;
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        <p className="font-bold text-[10px] uppercase tracking-wider">
          {label}
        </p>
      </div>
      <div className="pl-5.5 font-medium text-sm">
        {statusVariant ? (
          <Badge
            variant={statusVariant === "success" ? "secondary" : "destructive"}
            className="h-5 px-1.5 text-[10px]"
          >
            {value || notAvailableLabel}
          </Badge>
        ) : (
          value || notAvailableLabel
        )}
      </div>
    </div>
  );
}

function PatientConnectionsTable({
  caregiverId,
  connections,
  onChange,
  isMobile,
}: {
  caregiverId: string;
  connections: AdminCaregiverConnection[];
  onChange: () => void;
  isMobile: boolean;
}) {
  const translations = useTranslations();
  const t = translations.admin.caregivers;
  const commonT = translations.common;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });
  const removeFetcher = useFetcher<AdminCaregiverActionResponse>();
  const lastDataRef = useRef(removeFetcher.data);

  useEffect(() => {
    if (removeFetcher.state !== "idle" || !removeFetcher.data) {
      return;
    }

    if (removeFetcher.data === lastDataRef.current) {
      return;
    }
    lastDataRef.current = removeFetcher.data;

    if (removeFetcher.data.status === "success") {
      toast.success(removeFetcher.data.message ?? t.patients.toasts.removed);
      onChange();
    } else if (removeFetcher.data.status === "error") {
      toast.error(removeFetcher.data.message ?? t.patients.toasts.removeFailed);
    }
  }, [
    removeFetcher.state,
    removeFetcher.data,
    onChange,
    t.patients.toasts.removed,
    t.patients.toasts.removeFailed,
  ]);

  if (isMobile) {
    return (
      <div className="space-y-3">
        {connections.map((connection) => {
          const invitedAtLabel =
            formatRelativeTime(connection.invitedAt) || t.table.notAvailable;
          const relationshipLabel =
            connection.relationship ?? t.table.notAvailable;
          const accessLabel =
            connection.accessLevel === "edit"
              ? t.patients.add.accessLevels.edit
              : t.patients.add.accessLevels.view;
          const statusLabel =
            connection.status === "accepted"
              ? t.patients.add.statuses.accepted
              : connection.status === "pending"
                ? t.patients.add.statuses.pending
                : t.patients.add.statuses.revoked;
          const statusVariant =
            connection.status === "accepted"
              ? "secondary"
              : connection.status === "pending"
                ? "outline"
                : "destructive";

          return (
            <Card
              key={connection.id}
              className="border-border/60 bg-muted/20 shadow-sm"
            >
              <CardContent className="space-y-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-sm">
                    {connection.patientName}
                  </p>
                  <p className="truncate text-muted-foreground text-xs">
                    {connection.patientEmail}
                  </p>
                </div>

                <dl className="grid gap-1.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">
                      {t.patients.table.headers.relationship}
                    </dt>
                    <dd className="text-right font-medium">
                      {relationshipLabel}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">
                      {t.patients.table.headers.invited}
                    </dt>
                    <dd className="text-right font-medium">{invitedAtLabel}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2">
                  <Badge
                    variant="secondary"
                    className="h-6 px-2 text-[11px] capitalize"
                  >
                    {accessLabel}
                  </Badge>
                  <Badge
                    variant={statusVariant}
                    className="h-6 px-2 text-[11px] capitalize"
                  >
                    {statusLabel}
                  </Badge>
                </div>

                <div className="grid gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11 w-full px-4 md:min-h-9 md:px-3"
                    asChild
                  >
                    <Link
                      to={`/admin/patients/${connection.patientId}`}
                      prefetch="intent"
                    >
                      <UserIcon className="h-4 w-4" />
                      {t.table.actions.open}
                    </Link>
                  </Button>
                  <EditPatientConnectionDialog
                    caregiverId={caregiverId}
                    connection={connection}
                    onSuccess={onChange}
                    triggerClassName="w-full justify-start"
                  />
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11 w-full px-4 text-destructive hover:text-destructive md:min-h-9 md:px-3"
                      >
                        <Trash2Icon className="h-4 w-4" />
                        {commonT.actions.remove}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          {t.patients.removeDialog.title}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          {t.patients.removeDialog.description}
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
                              "admin:caregiver.patient:remove",
                            );
                            formData.append("caregiverId", caregiverId);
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
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }

  return (
    <Table className="min-w-[760px]">
      <TableHeader>
        <TableRow>
          <TableHead className="h-11 bg-muted/40 md:h-9">
            {t.patients.table.headers.patient}
          </TableHead>
          <TableHead className="h-11 bg-muted/40 md:h-9">
            {t.patients.table.headers.relationship}
          </TableHead>
          <TableHead className="h-11 bg-muted/40 md:h-9">
            {t.patients.table.headers.permissions}
          </TableHead>
          <TableHead className="h-11 bg-muted/40 md:h-9">
            {t.patients.table.headers.status}
          </TableHead>
          <TableHead className="h-11 bg-muted/40 text-right md:h-9">
            {t.patients.table.headers.actions}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {connections.map((connection) => (
          <TableRow key={connection.id} className="hover:bg-accent/40">
            <TableCell>
              <div className="flex flex-col">
                <span className="font-medium text-sm">
                  {connection.patientName}
                </span>
                <span className="text-muted-foreground text-xs">
                  {connection.patientEmail}
                </span>
                <span className="mt-1 text-[10px] text-muted-foreground">
                  {t.patients.table.headers.invited}{" "}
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
                  ? t.patients.add.accessLevels.edit
                  : t.patients.add.accessLevels.view}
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
                  ? t.patients.add.statuses.accepted
                  : connection.status === "pending"
                    ? t.patients.add.statuses.pending
                    : t.patients.add.statuses.revoked}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 md:h-8 md:w-8"
                  asChild
                >
                  <Link
                    to={`/admin/patients/${connection.patientId}`}
                    prefetch="intent"
                  >
                    <UserIcon className="h-4 w-4" />
                    <span className="sr-only">{t.table.actions.open}</span>
                  </Link>
                </Button>
                <EditPatientConnectionDialog
                  caregiverId={caregiverId}
                  connection={connection}
                  onSuccess={onChange}
                />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11 text-destructive md:h-8 md:w-8"
                    >
                      <Trash2Icon className="h-4 w-4" />
                      <span className="sr-only">{commonT.actions.remove}</span>
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        {t.patients.removeDialog.title}
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {t.patients.removeDialog.description}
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
                            "admin:caregiver.patient:remove",
                          );
                          formData.append("caregiverId", caregiverId);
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
