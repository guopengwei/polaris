import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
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
import type { AdminPatientDetail } from "~/lib/services/admin-patients.server";
import { adminPatientUpdateSchema } from "~/lib/validations/admin-patients";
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

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }
    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message ?? "Patient updated.");
      setOpen(false);
      onSuccess?.();
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message ?? "Unable to update patient.");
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
        <Button variant="outline" size="sm">
          Edit profile
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-2xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Edit patient</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Update patient details. Changes will be visible to their support
            team immediately.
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
              <Label htmlFor={fields.name.id}>Full name</Label>
              <Input
                {...getInputProps(fields.name, { type: "text" })}
                placeholder="Full name"
                autoComplete="name"
              />
              <ErrorList errors={fields.name.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.email.id}>Email</Label>
              <Input
                {...getInputProps(fields.email, { type: "email" })}
                placeholder="Email"
                autoComplete="email"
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
              />
              <ErrorList errors={fields.primaryDiagnosis.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.diagnosisStage.id}>Diagnosis stage</Label>
              <Input
                {...getInputProps(fields.diagnosisStage, { type: "text" })}
              />
              <ErrorList errors={fields.diagnosisStage.errors} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.careFacility.id}>Care facility</Label>
              <Input
                {...getInputProps(fields.careFacility, { type: "text" })}
              />
              <ErrorList errors={fields.careFacility.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.oncologyLead.id}>Oncology lead</Label>
              <Input
                {...getInputProps(fields.oncologyLead, { type: "text" })}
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
              {isSubmitting ? "Saving..." : "Save changes"}
            </Button>
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
