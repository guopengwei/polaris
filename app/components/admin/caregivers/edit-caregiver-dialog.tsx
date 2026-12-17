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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Switch } from "~/components/ui/switch";
import { DEFAULT_CAREGIVER_USER_ROLE } from "~/lib/constants/roles";
import { consumeFetcherDataOnce } from "~/lib/fetcher/consume-fetcher-data-once";
import { useTranslations } from "~/lib/i18n/context";
import type { AdminCaregiverDetail } from "~/lib/services/admin-caregivers.server";
import { createAdminCaregiverSchemas } from "~/lib/validations/admin-caregivers";
import type { AdminCaregiverActionResponse } from "~/types/admin-caregivers";

type EditCaregiverDialogProps = {
  caregiver: AdminCaregiverDetail;
  onSuccess?: () => void;
};

const ROLE_OPTIONS = [
  "caregiver_support",
  "caregiver_family_doctor",
  "caregiver_oncologist",
] as const;

export function EditCaregiverDialog({
  caregiver,
  onSuccess,
}: EditCaregiverDialogProps) {
  const [open, setOpen] = useState(false);
  const [isProfessional, setIsProfessional] = useState(
    caregiver.isProfessional,
  );
  const translations = useTranslations();
  const t = translations.admin.caregivers;
  // Simple property access - no need for useMemo
  const schema =
    createAdminCaregiverSchemas(translations).adminCaregiverUpdateSchema;
  const fetcher = useFetcher<AdminCaregiverActionResponse>({
    key: `edit-caregiver-${caregiver.id}`,
  });
  const isSubmitting = fetcher.state !== "idle";
  const lastDataRef = useRef(fetcher.data);

  const [form, fields] = useForm({
    id: `admin-caregiver-update-${caregiver.id}`,
    constraint: getZodConstraint(schema),
    shouldRevalidate: "onBlur",
    lastResult: fetcher.data?.submission,
    defaultValue: {
      intent: "admin:caregiver:update",
      caregiverId: caregiver.id,
      name: caregiver.name,
      email: caregiver.email,
      role: caregiver.role,
    },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema });
    },
  });

  useEffect(() => {
    const response = consumeFetcherDataOnce(
      fetcher.state,
      fetcher.data,
      lastDataRef,
    );

    if (!response) {
      return;
    }

    if (response.status === "success") {
      toast.success(response.message ?? t.edit.toasts.updated);
      setOpen(false);
      onSuccess?.();
    } else if (response.status === "error") {
      toast.error(response.message ?? t.edit.toasts.updateFailed);
    }
  }, [
    fetcher.state,
    fetcher.data,
    onSuccess,
    t.edit.toasts.updated,
    t.edit.toasts.updateFailed,
  ]);

  useEffect(() => {
    if (open) {
      setIsProfessional(caregiver.isProfessional);
    }
  }, [caregiver.isProfessional, open]);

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
          className="min-h-11 px-4 md:min-h-8 md:px-3"
        >
          {t.edit.trigger}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="sm:max-w-lg">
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
            value="admin:caregiver:update"
          />
          <input
            {...getInputProps(fields.caregiverId, { type: "hidden" })}
            value={caregiver.id}
          />
          <input
            type="hidden"
            name={fields.isProfessional.name}
            value={String(isProfessional)}
          />
          <div className="space-y-2">
            <Label htmlFor={fields.name.id}>{t.create.fullName}</Label>
            <Input
              {...getInputProps(fields.name, { type: "text" })}
              placeholder={t.create.placeholders.name}
              autoComplete="name"
            />
            <ErrorList errors={fields.name.errors} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={fields.email.id}>{t.create.email}</Label>
            <Input
              {...getInputProps(fields.email, { type: "email" })}
              placeholder={t.create.placeholders.email}
              autoComplete="email"
              readOnly
            />
            <ErrorList errors={fields.email.errors} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={fields.role.id}>{t.create.role}</Label>
            <Select
              name={fields.role.name}
              defaultValue={
                typeof fields.role.initialValue === "string"
                  ? fields.role.initialValue
                  : DEFAULT_CAREGIVER_USER_ROLE
              }
            >
              <SelectTrigger>
                <SelectValue placeholder={t.create.placeholders.role} />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {translations.common.roles[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <ErrorList errors={fields.role.errors} />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5 pr-4">
              <Label htmlFor={fields.isProfessional.id}>
                {t.edit.professionalMembership}
              </Label>
              <p className="text-muted-foreground text-sm">
                {t.edit.professionalMembershipDescription}
              </p>
            </div>
            <Switch
              id={fields.isProfessional.id}
              checked={isProfessional}
              onCheckedChange={setIsProfessional}
            />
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
