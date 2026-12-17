import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import { ErrorList } from "~/components/forms";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "~/components/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useTranslations } from "~/lib/i18n/context";
import type { AdminCaregiverConnection } from "~/lib/services/admin-caregivers.server";
import { cn } from "~/lib/utils";
import { createAdminCaregiverSchemas } from "~/lib/validations/admin-caregivers";
import type { AdminCaregiverActionResponse } from "~/types/admin-caregivers";

type EditPatientConnectionDialogProps = {
  caregiverId: string;
  connection: AdminCaregiverConnection;
  onSuccess?: () => void;
  triggerClassName?: string;
};

const ACCESS_LEVEL_OPTIONS = ["view", "edit"] as const;
const STATUS_OPTIONS = ["pending", "accepted", "revoked"] as const;

export function EditPatientConnectionDialog({
  caregiverId,
  connection,
  onSuccess,
  triggerClassName,
}: EditPatientConnectionDialogProps) {
  const translations = useTranslations();
  const t = translations.admin.caregivers.patients.edit;
  // Simple property access - no need for useMemo
  const schema =
    createAdminCaregiverSchemas(translations).adminCaregiverPatientUpdateSchema;
  const [open, setOpen] = useState(false);
  const fetcher = useFetcher<AdminCaregiverActionResponse>({
    key: `caregiver-patient-update-${connection.id}`,
  });
  const isSubmitting = fetcher.state !== "idle";

  const [form, fields] = useForm({
    id: `admin-caregiver-patient-update-${connection.id}`,
    constraint: getZodConstraint(schema),
    shouldRevalidate: "onBlur",
    lastResult: fetcher.data?.submission,
    defaultValue: {
      intent: "admin:caregiver.patient:update",
      caregiverId,
      relationshipId: connection.id,
      relationship: connection.relationship ?? "",
      accessLevel: connection.requestedAccessLevel,
      grantRevision: String(connection.grantRevision),
      status: connection.status,
    },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema });
    },
  });

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }
    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message ?? t.toasts.updated);
      setOpen(false);
      onSuccess?.();
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message ?? t.toasts.updateFailed);
    }
  }, [
    fetcher.state,
    fetcher.data,
    onSuccess,
    t.toasts.updateFailed,
    t.toasts.updated,
  ]);

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) setOpen(next);
      }}
    >
      <ResponsiveDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("min-h-11 px-4 md:min-h-8 md:px-3", triggerClassName)}
        >
          {translations.common.actions.edit}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t.descriptionTemplate.replace("{name}", connection.patientName)}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form
          method="post"
          className="space-y-4"
          {...getFormProps(form)}
        >
          <input
            {...getInputProps(fields.intent, { type: "hidden" })}
            value="admin:caregiver.patient:update"
          />
          <input
            {...getInputProps(fields.caregiverId, { type: "hidden" })}
            value={caregiverId}
          />
          <input
            type="hidden"
            name={fields.grantRevision.name}
            defaultValue={fields.grantRevision.initialValue}
          />
          <input
            {...getInputProps(fields.relationshipId, { type: "hidden" })}
            value={connection.id}
          />
          <div className="space-y-2">
            <Label htmlFor={fields.relationship.id}>
              {t.fields.relationship}
            </Label>
            <Input
              {...getInputProps(fields.relationship, { type: "text" })}
              placeholder={t.placeholders.relationship}
            />
            <ErrorList errors={fields.relationship.errors} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.accessLevel.id}>
                {t.fields.permissions}
              </Label>
              <Select
                name={fields.accessLevel.name}
                defaultValue={
                  typeof fields.accessLevel.initialValue === "string"
                    ? fields.accessLevel.initialValue
                    : "view"
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t.placeholders.accessLevel} />
                </SelectTrigger>
                <SelectContent>
                  {ACCESS_LEVEL_OPTIONS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {t.accessLevels[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ErrorList errors={fields.accessLevel.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.status.id}>{t.fields.status}</Label>
              <Select
                name={fields.status.name}
                defaultValue={
                  typeof fields.status.initialValue === "string"
                    ? fields.status.initialValue
                    : "pending"
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t.placeholders.status} />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {t.statuses[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ErrorList errors={fields.status.errors} />
            </div>
          </div>
          <ResponsiveDialogFooter>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 px-4 md:min-h-9 md:px-3"
            >
              {isSubmitting ? t.actions.saving : t.actions.save}
            </Button>
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
