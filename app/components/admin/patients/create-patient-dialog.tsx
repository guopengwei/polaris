import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { useEffect, useState } from "react";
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
import { adminPatientCreateSchema } from "~/lib/validations/admin-patients";
import type { AdminPatientActionResponse } from "~/types/admin-patients";

type CreatePatientDialogProps = {
  fetcher: FetcherWithComponents<AdminPatientActionResponse>;
  onSuccess?: () => void;
};

export function CreatePatientDialog({
  fetcher,
  onSuccess,
}: CreatePatientDialogProps) {
  const [open, setOpen] = useState(false);
  const isSubmitting = fetcher.state !== "idle";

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

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }

    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message ?? "Patient added.");
      setOpen(false);
      onSuccess?.();
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message ?? "Unable to save patient.");
    }
  }, [fetcher.state, fetcher.data, onSuccess]);

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) setOpen(next);
      }}
    >
      <ResponsiveDialogTrigger asChild>
        <Button size="sm">Add patient</Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>New patient</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Create a patient record so the support team can connect and upload
            documents on their behalf.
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
              <Label htmlFor={fields.name.id}>Full name</Label>
              <Input
                {...getInputProps(fields.name, { type: "text" })}
                placeholder="Jordan Matthews"
                autoComplete="name"
                required
              />
              <ErrorList errors={fields.name.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.email.id}>Email</Label>
              <Input
                {...getInputProps(fields.email, { type: "email" })}
                placeholder="patient@example.com"
                autoComplete="email"
                required
              />
              <ErrorList errors={fields.email.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.preferredName.id}>Preferred name</Label>
              <Input
                {...getInputProps(fields.preferredName, { type: "text" })}
                placeholder="Optional"
              />
              <ErrorList errors={fields.preferredName.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.preferredLanguage.id}>
                Preferred language
              </Label>
              <Input
                {...getInputProps(fields.preferredLanguage, { type: "text" })}
                placeholder="Optional"
              />
              <ErrorList errors={fields.preferredLanguage.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.primaryDiagnosis.id}>
                Primary diagnosis
              </Label>
              <Input
                {...getInputProps(fields.primaryDiagnosis, { type: "text" })}
                placeholder="Optional"
              />
              <ErrorList errors={fields.primaryDiagnosis.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.diagnosisStage.id}>Diagnosis stage</Label>
              <Input
                {...getInputProps(fields.diagnosisStage, { type: "text" })}
                placeholder="Optional"
              />
              <ErrorList errors={fields.diagnosisStage.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.careFacility.id}>Care facility</Label>
              <Input
                {...getInputProps(fields.careFacility, { type: "text" })}
                placeholder="Optional"
              />
              <ErrorList errors={fields.careFacility.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.oncologyLead.id}>Oncology lead</Label>
              <Input
                {...getInputProps(fields.oncologyLead, { type: "text" })}
                placeholder="Optional"
              />
              <ErrorList errors={fields.oncologyLead.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.dateOfBirth.id}>Date of birth</Label>
              <Input {...getInputProps(fields.dateOfBirth, { type: "date" })} />
              <ErrorList errors={fields.dateOfBirth.errors} />
            </div>
          </div>
          <ResponsiveDialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save patient"}
            </Button>
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
