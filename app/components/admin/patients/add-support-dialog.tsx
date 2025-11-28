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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { adminSupportAddSchema } from "~/lib/validations/admin-patients";
import type { AdminPatientActionResponse } from "~/types/admin-patients";

type AddSupportDialogProps = {
  patientId: string;
  onSuccess?: () => void;
};

const ACCESS_LEVEL_OPTIONS = [
  { value: "view", label: "View only" },
  { value: "edit", label: "Can manage" },
] as const;

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "accepted", label: "Accepted" },
  { value: "revoked", label: "Revoked" },
] as const;

export function AddSupportDialog({
  patientId,
  onSuccess,
}: AddSupportDialogProps) {
  const [open, setOpen] = useState(false);
  const fetcher = useFetcher<AdminPatientActionResponse>({
    key: `support-add-${patientId}`,
  });
  const isSubmitting = fetcher.state !== "idle";

  const [form, fields] = useForm({
    id: `admin-support-add-${patientId}`,
    constraint: getZodConstraint(adminSupportAddSchema),
    shouldRevalidate: "onBlur",
    lastResult: fetcher.data?.submission,
    defaultValue: {
      intent: "admin:patient.support:add",
      patientId,
      accessLevel: "view",
      status: "pending",
    },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: adminSupportAddSchema });
    },
  });

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }
    if (fetcher.data.status === "success") {
      toast.success(fetcher.data.message ?? "Support member added.");
      setOpen(false);
      onSuccess?.();
    } else if (fetcher.data.status === "error") {
      toast.error(fetcher.data.message ?? "Unable to add support member.");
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
        <Button size="sm">Add support member</Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-lg">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            Invite support team member
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Connect caregivers, family members, or clinicians to this patient.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form
          method="post"
          className="space-y-4"
          {...getFormProps(form)}
        >
          <input
            {...getInputProps(fields.intent, { type: "hidden" })}
            value="admin:patient.support:add"
          />
          <input
            {...getInputProps(fields.patientId, { type: "hidden" })}
            value={patientId}
          />
          <div className="space-y-2">
            <Label htmlFor={fields.caregiverEmail.id}>Email</Label>
            <Input
              {...getInputProps(fields.caregiverEmail, { type: "email" })}
              placeholder="support@example.com"
              autoComplete="email"
            />
            <ErrorList errors={fields.caregiverEmail.errors} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={fields.relationship.id}>
              Relationship (optional)
            </Label>
            <Input
              {...getInputProps(fields.relationship, { type: "text" })}
              placeholder="e.g. Sister, Oncologist"
            />
            <ErrorList errors={fields.relationship.errors} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={fields.accessLevel.id}>Permissions</Label>
              <Select
                name={fields.accessLevel.name}
                defaultValue={
                  typeof fields.accessLevel.initialValue === "string"
                    ? fields.accessLevel.initialValue
                    : "view"
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select level" />
                </SelectTrigger>
                <SelectContent>
                  {ACCESS_LEVEL_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ErrorList errors={fields.accessLevel.errors} />
            </div>
            <div className="space-y-2">
              <Label htmlFor={fields.status.id}>Status</Label>
              <Select
                name={fields.status.name}
                defaultValue={
                  typeof fields.status.initialValue === "string"
                    ? fields.status.initialValue
                    : "pending"
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ErrorList errors={fields.status.errors} />
            </div>
          </div>
          <ResponsiveDialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Inviting..." : "Invite support"}
            </Button>
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
