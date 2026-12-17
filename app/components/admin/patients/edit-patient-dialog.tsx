import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useEffect, useRef, useState } from "react";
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
import { useTranslations } from "~/lib/i18n/context";
import type { AdminPatientDetail } from "~/lib/services/admin-patients.server";
import { createAdminPatientSchemas } from "~/lib/validations/admin-patients";
import type { AdminPatientActionResponse } from "~/types/admin-patients";

type EditPatientDialogProps = {
  patient: AdminPatientDetail;
  onSuccess?: () => void;
};

export function EditPatientDialog({
  patient,
  onSuccess,
}: EditPatientDialogProps) {
  const [open, setOpen] = useState(false);
  const dictionary = useTranslations();
  const t = dictionary.admin.patients;
  // Simple property access - no need for useMemo
  const adminPatientUpdateSchema =
    createAdminPatientSchemas(dictionary).adminPatientUpdateSchema;
  const fetcher = useFetcher<AdminPatientActionResponse>({
    key: `edit-patient-${patient.id}`,
  });
  const isSubmitting = fetcher.state !== "idle";

  const [form, fields] = useForm({
    id: `admin-patient-update-${patient.id}`,
    constraint: getZodConstraint(adminPatientUpdateSchema),
    shouldRevalidate: "onBlur",
    lastResult: fetcher.data?.submission,
    defaultValue: {
      intent: "admin:patient:update",
      patientId: patient.id,
      name: patient.name,
      email: patient.email,
      preferredName: patient.profile.preferredName ?? "",
      preferredLanguage: patient.profile.preferredLanguage ?? "",
      primaryDiagnosis: patient.profile.primaryDiagnosis ?? "",
      diagnosisStage: patient.profile.diagnosisStage ?? "",
      careFacility: patient.profile.careFacility ?? "",
      oncologyLead: patient.profile.oncologyLead ?? "",
      dateOfBirth: patient.profile.dateOfBirth ?? "",
    },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: adminPatientUpdateSchema });
    },
  });

  const consumed = useRef(fetcher.data);
  useEffect(() => {
    if (
      fetcher.state !== "idle" ||
      !fetcher.data ||
      fetcher.data === consumed.current
    )
      return;
    consumed.current = fetcher.data;
    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message ?? t.edit.toasts.updated);
      setOpen(false);
      onSuccess?.();
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message ?? t.edit.toasts.updateFailed);
    }
  }, [
    fetcher.state,
    fetcher.data,
    onSuccess,
    t.edit.toasts.updateFailed,
    t.edit.toasts.updated,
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
          className="min-h-11 px-4 md:min-h-9 md:px-3"
        >
          {t.edit.trigger}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-2xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t.edit.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t.edit.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form
          method="post"
          className="space-y-4"
          {...getFormProps(form)}
        >
          <input
            {...getInputProps(fields.intent, { type: "hidden" })}
            value="admin:patient:update"
          />
          <input
            {...getInputProps(fields.patientId, { type: "hidden" })}
            value={patient.id}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.name.id}>{t.create.fullName}</Label>
              <Input
                {...getInputProps(fields.name, { type: "text" })}
                placeholder={t.create.fullName}
                autoComplete="name"
              />
              <ErrorList errors={fields.name.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.email.id}>{t.create.email}</Label>
              <Input
                {...getInputProps(fields.email, { type: "email" })}
                placeholder={t.create.email}
                autoComplete="email"
                readOnly
              />
              <ErrorList errors={fields.email.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.preferredName.id}>
                {t.create.preferredName}
              </Label>
              <Input
                {...getInputProps(fields.preferredName, { type: "text" })}
                placeholder={t.create.placeholders.optional}
              />
              <ErrorList errors={fields.preferredName.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.preferredLanguage.id}>
                {t.create.preferredLanguage}
              </Label>
              <Input
                {...getInputProps(fields.preferredLanguage, { type: "text" })}
                placeholder={t.create.placeholders.optional}
              />
              <ErrorList errors={fields.preferredLanguage.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.primaryDiagnosis.id}>
                {t.create.primaryDiagnosis}
              </Label>
              <Input
                {...getInputProps(fields.primaryDiagnosis, { type: "text" })}
              />
              <ErrorList errors={fields.primaryDiagnosis.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.diagnosisStage.id}>
                {t.create.diagnosisStage}
              </Label>
              <Input
                {...getInputProps(fields.diagnosisStage, { type: "text" })}
              />
              <ErrorList errors={fields.diagnosisStage.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.careFacility.id}>
                {t.create.careFacility}
              </Label>
              <Input
                {...getInputProps(fields.careFacility, { type: "text" })}
              />
              <ErrorList errors={fields.careFacility.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.oncologyLead.id}>
                {t.create.oncologyLead}
              </Label>
              <Input
                {...getInputProps(fields.oncologyLead, { type: "text" })}
              />
              <ErrorList errors={fields.oncologyLead.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.dateOfBirth.id}>
                {t.create.dateOfBirth}
              </Label>
              <Input {...getInputProps(fields.dateOfBirth, { type: "date" })} />
              <ErrorList errors={fields.dateOfBirth.errors} />
            </div>
          </div>
          <ResponsiveDialogFooter>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 px-4 md:min-h-9 md:px-3"
            >
              {isSubmitting ? t.edit.saving : t.edit.save}
            </Button>
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
