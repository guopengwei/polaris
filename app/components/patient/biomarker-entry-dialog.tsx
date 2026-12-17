import {
  getFormProps,
  getInputProps,
  type SubmissionResult,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v3";
import { PlusIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFetcher, useParams } from "react-router";
import { toast } from "sonner";
import { ErrorList, LoadingButton } from "~/components/forms";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "~/components/ui/responsive-dialog";
import { consumeFetcherDataOnce } from "~/lib/fetcher/consume-fetcher-data-once";
import { useI18n } from "~/lib/i18n/context";
import {
  type BiomarkerEntryInput,
  type BiomarkerEntrySubmission,
  createBiomarkerEntrySchema,
} from "~/lib/validations/patient-insights";

export type BiomarkerActionResponse = {
  status: "success" | "error";
  message: string;
  submission?: SubmissionResult<string[]>;
};

export function BiomarkerEntryDialog() {
  const { patientId, proxyPatientId } = useParams();
  const { language } = useI18n();
  return (
    <ScopedEntryDialog
      key={JSON.stringify([patientId, proxyPatientId, language])}
    />
  );
}

function ScopedEntryDialog() {
  const fetcher = useFetcher<BiomarkerActionResponse>();
  const last = useRef(fetcher.data);
  const [resultType, setResultType] =
    useState<BiomarkerEntryInput["resultType"]>("numeric");
  const [open, setOpen] = useState(false);
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const isSubmitting = fetcher.state !== "idle";
  const { dictionary, language } = useI18n();
  const biomarkerEntrySchema = useMemo(
    () => createBiomarkerEntrySchema(dictionary, language),
    [dictionary, language],
  );

  const [form, fields] = useForm<BiomarkerEntryInput, BiomarkerEntrySubmission>(
    {
      id: "biomarker-entry-form",
      constraint: getZodConstraint(biomarkerEntrySchema),
      onValidate({ formData }) {
        return parseWithZod(formData, { schema: biomarkerEntrySchema });
      },
      shouldRevalidate: "onBlur",
      defaultValue: {
        intent: "biomarker:create",
        observedAt: new Date().toISOString().slice(0, 10),
      },
      lastResult: fetcher.data?.submission,
    },
  );

  const t = dictionary.dashboard.biomarkers;

  useEffect(() => {
    const completed = consumeFetcherDataOnce(fetcher.state, fetcher.data, last);
    if (!completed) return;
    if (completed.status === "success") {
      const message = completed.message || t.toasts.saved;
      toast.success(message);
      setLiveMessage(message);
      setOpen(false);
      setResultType("numeric");
    } else {
      const message = completed.message || t.toasts.saveError;
      toast.error(message);
      setLiveMessage(message);
    }
  }, [fetcher.state, fetcher.data, t]);

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) {
          setOpen(next);
        }
      }}
    >
      <ResponsiveDialogTrigger asChild>
        <Button
          size="sm"
          className="min-h-11 md:min-h-9"
          data-biomarker-trigger
        >
          <PlusIcon className="me-2 size-4" aria-hidden />
          <span className="hidden sm:inline">{t.dialog.trigger}</span>
          <span className="sm:hidden">
            {t.dialog.trigger.split(" ")?.[0] ?? t.dialog.trigger}
          </span>
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
        <div aria-live="assertive" className="sr-only">
          {liveMessage}
        </div>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t.dialog.title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t.dialog.description}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <fetcher.Form
          method="post"
          className="space-y-4"
          {...getFormProps(form)}
        >
          <input
            type="hidden"
            name={fields.intent.name}
            value="biomarker:create"
          />
          <input
            type="hidden"
            name={fields.resultType.name}
            value={resultType}
          />
          <input type="hidden" name="inputLanguage" value={language} />
          <ErrorList id={form.errorId} errors={form.errors} />
          <ErrorList
            id={fields.resultType.errorId}
            errors={fields.resultType.errors}
          />
          {fetcher.data?.status === "error" && !isSubmitting ? (
            <p role="alert" className="text-destructive text-sm">
              {fetcher.data.message ||
                (fetcher.data.submission?.error
                  ? t.toasts.invalid
                  : t.toasts.saveError)}
            </p>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor={fields.biomarker.id}>
              {t.dialog.form.biomarkerLabel}
            </Label>
            <Input
              placeholder={t.dialog.form.biomarkerPlaceholder}
              autoComplete="off"
              {...getInputProps(fields.biomarker, { type: "text" })}
            />
            <ErrorList
              id={fields.biomarker.errorId}
              errors={fields.biomarker.errors}
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={resultType === "qualitative"}
              onChange={(e) =>
                setResultType(
                  e.currentTarget.checked ? "qualitative" : "numeric",
                )
              }
              disabled={isSubmitting}
            />
            {t.status.qualitativeHelper}
          </label>
          {resultType === "qualitative" ? (
            <div key="qualitative" className="space-y-2">
              <Label htmlFor={fields.stringValue.id}>
                {t.dialog.form.valueLabel}
              </Label>
              <Input
                autoComplete="off"
                {...getInputProps(fields.stringValue, { type: "text" })}
              />
              <ErrorList
                id={fields.stringValue.errorId}
                errors={fields.stringValue.errors}
              />
            </div>
          ) : (
            <div key="numeric" className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)]">
                <div className="space-y-2">
                  <Label htmlFor={fields.value.id}>
                    {t.dialog.form.valueLabel}
                  </Label>
                  <Input
                    inputMode="decimal"
                    autoComplete="off"
                    {...getInputProps(fields.value, { type: "text" })}
                  />
                  <ErrorList
                    id={fields.value.errorId}
                    errors={fields.value.errors}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={fields.unit.id}>
                    {t.dialog.form.unitLabel}
                  </Label>
                  <Input
                    placeholder={t.dialog.form.unitPlaceholder}
                    autoComplete="off"
                    {...getInputProps(fields.unit, { type: "text" })}
                  />
                  <ErrorList
                    id={fields.unit.errorId}
                    errors={fields.unit.errors}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor={fields.referenceMin.id}>
                    {t.dialog.form.refMinLabel}
                  </Label>
                  <Input
                    inputMode="decimal"
                    placeholder={t.dialog.form.optionalPlaceholder}
                    {...getInputProps(fields.referenceMin, { type: "text" })}
                  />
                  <ErrorList
                    id={fields.referenceMin.errorId}
                    errors={fields.referenceMin.errors}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={fields.referenceMax.id}>
                    {t.dialog.form.refMaxLabel}
                  </Label>
                  <Input
                    inputMode="decimal"
                    placeholder={t.dialog.form.optionalPlaceholder}
                    {...getInputProps(fields.referenceMax, { type: "text" })}
                  />
                  <ErrorList
                    id={fields.referenceMax.errorId}
                    errors={fields.referenceMax.errors}
                  />
                </div>
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor={fields.observedAt.id}>
              {t.dialog.form.observedLabel}
            </Label>
            <Input {...getInputProps(fields.observedAt, { type: "date" })} />
            <ErrorList
              id={fields.observedAt.errorId}
              errors={fields.observedAt.errors}
            />
          </div>

          <ResponsiveDialogFooter className="flex items-center gap-2">
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline" disabled={isSubmitting}>
                {t.dialog.form.cancel}
              </Button>
            </ResponsiveDialogClose>
            <LoadingButton
              buttonText={t.dialog.form.saveButton}
              loadingText={t.dialog.form.saving}
              isPending={isSubmitting}
            />
          </ResponsiveDialogFooter>
        </fetcher.Form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
