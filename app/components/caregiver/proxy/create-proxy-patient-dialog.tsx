import { getFormProps, getInputProps, useForm } from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod";
import { PlusCircleIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { ErrorList } from "~/components/forms";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "~/components/ui/responsive-dialog";
import { useTranslations } from "~/lib/i18n/context";
import { createProxyPatientSchema } from "~/lib/validations/proxy";

export function CreateProxyPatientDialog({
  maxProxyPatients,
}: {
  maxProxyPatients: number;
}) {
  const [open, setOpen] = useState(false);
  const fetcher = useFetcher();
  const isSubmitting = fetcher.state !== "idle";
  const { caregiver: t } = useTranslations().dashboard;
  const proxyT = t.proxy;
  const prevFetcherState = useRef(fetcher.state);

  // Close dialog after a successful submission (fetcher goes loading → idle with no error data).
  useEffect(() => {
    if (prevFetcherState.current !== "idle" && fetcher.state === "idle") {
      const hasErrors =
        fetcher.data &&
        typeof fetcher.data === "object" &&
        "submission" in fetcher.data;
      if (!hasErrors) {
        setOpen(false);
      }
    }
    prevFetcherState.current = fetcher.state;
  }, [fetcher.state, fetcher.data]);

  const [form, fields] = useForm({
    id: "create-proxy-patient",
    constraint: getZodConstraint(createProxyPatientSchema),
    shouldRevalidate: "onBlur",
    lastResult:
      fetcher.data &&
      typeof fetcher.data === "object" &&
      "submission" in fetcher.data
        ? fetcher.data.submission
        : undefined,
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: createProxyPatientSchema });
    },
  });

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) return;
        setOpen(next);
      }}
    >
      <ResponsiveDialogTrigger asChild>
        <Button className="min-h-11 px-4 md:min-h-9 md:px-3" size="sm">
          <PlusCircleIcon className="mr-2 size-4" aria-hidden />
          {proxyT.createButton}
        </Button>
      </ResponsiveDialogTrigger>

      <ResponsiveDialogContent className="sm:max-w-xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{proxyT.createTitle}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {proxyT.createDescription}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <fetcher.Form
          method="post"
          action="/api/proxy-patients"
          className="space-y-4"
          {...getFormProps(form)}
        >
          <input type="hidden" name="intent" value="create" />
          <div className="space-y-2">
            <Label htmlFor={fields.name.id}>{proxyT.nameLabel}</Label>
            <Input
              {...getInputProps(fields.name, { type: "text" })}
              className="min-h-11"
              placeholder={proxyT.namePlaceholder}
              required
            />
            <ErrorList errors={fields.name.errors} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.dateOfBirth.id}>
              {proxyT.dateOfBirthLabel}
            </Label>
            <Input
              {...getInputProps(fields.dateOfBirth, { type: "date" })}
              className="min-h-11"
            />
            <ErrorList errors={fields.dateOfBirth.errors} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.primaryDiagnosis.id}>
              {proxyT.primaryDiagnosisLabel}
            </Label>
            <Input
              {...getInputProps(fields.primaryDiagnosis, { type: "text" })}
              className="min-h-11"
              placeholder={proxyT.diagnosisPlaceholder}
            />
            <ErrorList errors={fields.primaryDiagnosis.errors} />
          </div>

          <div className="space-y-2">
            <Label htmlFor={fields.diagnosisStage.id}>
              {proxyT.diagnosisStageLabel}
            </Label>
            <Input
              {...getInputProps(fields.diagnosisStage, { type: "text" })}
              className="min-h-11"
              placeholder={proxyT.stagePlaceholder}
            />
            <ErrorList errors={fields.diagnosisStage.errors} />
          </div>

          <ErrorList errors={form.errors} id={form.errorId} />

          <Button
            type="submit"
            className="min-h-11 w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? proxyT.creating : proxyT.createButton}
          </Button>

          <p className="text-muted-foreground text-xs">
            {proxyT.maxReached.replace("{max}", String(maxProxyPatients))}
          </p>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
