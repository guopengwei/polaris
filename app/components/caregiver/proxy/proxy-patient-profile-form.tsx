import { Form } from "react-router";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

export type ProxyPatientProfileFormValues = {
  name: string;
  dateOfBirth: string | null;
  primaryDiagnosis: string | null;
  diagnosisStage: string | null;
};

type ProxyPatientProfileFormProps = {
  action?: string;
  className?: string;
  formId?: string;
  returnTo?: string;
  values: ProxyPatientProfileFormValues;
  onCancel?: () => void;
};

export function ProxyPatientProfileForm({
  action,
  className,
  formId = "proxy-patient-profile-form",
  returnTo,
  values,
  onCancel,
}: ProxyPatientProfileFormProps) {
  const { common, dashboard } = useTranslations();
  const proxyT = dashboard.caregiver.proxy;

  return (
    <Form
      method="post"
      action={action}
      className={cn("space-y-4", className)}
      id={formId}
    >
      <input type="hidden" name="intent" value="update-proxy-patient-profile" />
      {returnTo ? (
        <input type="hidden" name="returnTo" value={returnTo} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor={`${formId}-name`}>{proxyT.nameLabel}</Label>
          <Input
            id={`${formId}-name`}
            name="name"
            type="text"
            defaultValue={values.name}
            className="min-h-11"
            required
            maxLength={200}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${formId}-dateOfBirth`}>
            {proxyT.dateOfBirthLabel}
          </Label>
          <Input
            id={`${formId}-dateOfBirth`}
            name="dateOfBirth"
            type="date"
            defaultValue={values.dateOfBirth ?? ""}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${formId}-primaryDiagnosis`}>
            {proxyT.primaryDiagnosisLabel}
          </Label>
          <Input
            id={`${formId}-primaryDiagnosis`}
            name="primaryDiagnosis"
            type="text"
            defaultValue={values.primaryDiagnosis ?? ""}
            className="min-h-11"
            maxLength={500}
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor={`${formId}-diagnosisStage`}>
            {proxyT.diagnosisStageLabel}
          </Label>
          <Input
            id={`${formId}-diagnosisStage`}
            name="diagnosisStage"
            type="text"
            defaultValue={values.diagnosisStage ?? ""}
            className="min-h-11"
            maxLength={100}
          />
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            {common.actions.cancel}
          </Button>
        ) : null}
        <Button type="submit">{common.actions.save}</Button>
      </div>
    </Form>
  );
}
