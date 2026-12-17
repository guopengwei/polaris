import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { useEffect, useRef, useState } from "react";
import type { FetcherWithComponents } from "react-router";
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
import { cn } from "~/lib/utils";
import { createAdminPatientSchemas } from "~/lib/validations/admin-patients";
import type { AdminPatientActionResponse } from "~/types/admin-patients";

type CreatePatientDialogProps = {
  fetcher: FetcherWithComponents<AdminPatientActionResponse>;
  onSuccess?: () => void;
  triggerClassName?: string;
};

export function CreatePatientDialog({
  fetcher,
  onSuccess,
  triggerClassName,
}: CreatePatientDialogProps) {
  const [open, setOpen] = useState(false);
  const isSubmitting = fetcher.state !== "idle";
  const t = useTranslations();
  const patientT = t.admin.patients.create;
  // Simple property access - no need for useMemo
  const adminPatientCreateSchema =
    createAdminPatientSchemas(t).adminPatientCreateSchema;

  const [form, fields] = useForm({
    id: "admin-patient-create",
    constraint: getZodConstraint(adminPatientCreateSchema),
    shouldRevalidate: "onBlur",
    lastResult: fetcher.data?.submission,
    defaultValue: { intent: "admin:patient:create" },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: adminPatientCreateSchema });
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
      toast.success(fetcher.data.message ?? patientT.toasts.added);
      setOpen(false);
      onSuccess?.();
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message ?? patientT.toasts.saveFailed);
    }
  }, [
    fetcher.state,
    fetcher.data,
    onSuccess,
    patientT.toasts.added,
    patientT.toasts.saveFailed,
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
          size="sm"
          className={cn("min-h-11 px-4 md:min-h-9 md:px-3", triggerClassName)}
        >
          {patientT.addPatient}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{patientT.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {patientT.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form
          method="post"
          className="space-y-4"
          {...getFormProps(form)}
        >
          <input
            {...getInputProps(fields.intent, { type: "hidden" })}
            value="admin:patient:create"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.name.id}>{patientT.fullName}</Label>
              <Input
                {...getInputProps(fields.name, { type: "text" })}
                placeholder={patientT.placeholders.name}
                autoComplete="name"
                required
              />
              <ErrorList errors={fields.name.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.email.id}>{patientT.email}</Label>
              <Input
                {...getInputProps(fields.email, { type: "email" })}
                placeholder={patientT.placeholders.email}
                autoComplete="email"
                required
              />
              <ErrorList errors={fields.email.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.preferredName.id}>
                {patientT.preferredName}
              </Label>
              <Input
                {...getInputProps(fields.preferredName, { type: "text" })}
                placeholder={patientT.placeholders.optional}
              />
              <ErrorList errors={fields.preferredName.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.preferredLanguage.id}>
                {patientT.preferredLanguage}
              </Label>
              <Input
                {...getInputProps(fields.preferredLanguage, { type: "text" })}
                placeholder={patientT.placeholders.optional}
              />
              <ErrorList errors={fields.preferredLanguage.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.primaryDiagnosis.id}>
                {patientT.primaryDiagnosis}
              </Label>
              <Input
                {...getInputProps(fields.primaryDiagnosis, { type: "text" })}
                placeholder={patientT.placeholders.optional}
              />
              <ErrorList errors={fields.primaryDiagnosis.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.diagnosisStage.id}>
                {patientT.diagnosisStage}
              </Label>
              <Input
                {...getInputProps(fields.diagnosisStage, { type: "text" })}
                placeholder={patientT.placeholders.optional}
              />
              <ErrorList errors={fields.diagnosisStage.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.careFacility.id}>
                {patientT.careFacility}
              </Label>
              <Input
                {...getInputProps(fields.careFacility, { type: "text" })}
                placeholder={patientT.placeholders.optional}
              />
              <ErrorList errors={fields.careFacility.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.oncologyLead.id}>
                {patientT.oncologyLead}
              </Label>
              <Input
                {...getInputProps(fields.oncologyLead, { type: "text" })}
                placeholder={patientT.placeholders.optional}
              />
              <ErrorList errors={fields.oncologyLead.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.dateOfBirth.id}>
                {patientT.dateOfBirth}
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
              {isSubmitting ? patientT.creating : patientT.create}
            </Button>
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
