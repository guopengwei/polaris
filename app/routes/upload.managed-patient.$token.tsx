import { CheckCircle2Icon, ShieldCheckIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { data, Link } from "react-router";
import { AppLogo } from "~/components/app-logo";
import { DocumentUploadPanel } from "~/components/documents/document-upload-panel";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { DEFAULT_LANGUAGE, getLanguageMetadata } from "~/lib/i18n/config";
import { I18nProvider } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveAcceptLanguageHeader } from "~/lib/i18n/server";
import { resolveManagedPatientUploadLinkToken } from "~/lib/services/managed-patient-upload-link.server";
import type { Route } from "./+types/upload.managed-patient.$token";

export async function loader({ params, request }: Route.LoaderArgs) {
  const token = params.token;
  const browserLanguage = resolveAcceptLanguageHeader(
    request.headers.get("accept-language"),
  );
  const resolved = token
    ? await resolveManagedPatientUploadLinkToken(token)
    : null;

  if (!token || !resolved) {
    const language = browserLanguage ?? DEFAULT_LANGUAGE;
    const dictionary = getMergedDictionary(language);
    const direction = getLanguageMetadata(language).direction;
    return data({
      token: null,
      unavailable: true,
      agreementAccepted: false,
      language,
      direction,
      caregiverName: null,
      dictionary,
    });
  }

  const language = browserLanguage ?? resolved.language;
  const dictionary = getMergedDictionary(language);
  const direction = getLanguageMetadata(language).direction;
  return data({
    token,
    unavailable: false,
    agreementAccepted: false,
    caregiverName: resolved.caregiverName,
    language,
    direction,
    dictionary,
  });
}

export function meta({ data: loaderData, matches }: Route.MetaArgs) {
  const fallbackTitle = getMetaDictionary(matches)?.publicUpload?.metaTitle;
  return pageTitle(
    loaderData?.dictionary?.publicUpload?.metaTitle ?? fallbackTitle,
  );
}

export default function ManagedPatientUploadRoute({
  loaderData,
}: Route.ComponentProps) {
  return (
    <ManagedPatientUploadView key={loaderData.token} loaderData={loaderData} />
  );
}

function ManagedPatientUploadView({
  loaderData,
}: Pick<Route.ComponentProps, "loaderData">) {
  const [agreementAccepted, setAgreementAccepted] = useState(
    loaderData.agreementAccepted,
  );
  const [submissionReceipt, setSubmissionReceipt] = useState<{
    fileName: string;
    submissionReference?: string;
    submittedAt?: string;
  } | null>(null);
  const submissionCompleted = submissionReceipt !== null;
  const copy = loaderData.dictionary.publicUpload;
  const subtitle = loaderData.unavailable
    ? copy.subtitle
    : formatPublicUploadSubtitle(
        copy.subtitle,
        loaderData.caregiverName ?? "your caregiver",
      );
  const additionalFields = useCallback(
    () =>
      agreementAccepted && !submissionCompleted
        ? { agreementAccepted: "true" }
        : null,
    [agreementAccepted, submissionCompleted],
  );
  const endpoint = useMemo(
    () =>
      loaderData.token
        ? `/api/managed-patient-upload-links/${encodeURIComponent(
            loaderData.token,
          )}/documents`
        : "",
    [loaderData.token],
  );
  const recoveredEndpoint = useMemo(
    () =>
      loaderData.token
        ? `/api/managed-patient-upload-links/${encodeURIComponent(
            loaderData.token,
          )}/recovered-reports`
        : "",
    [loaderData.token],
  );

  return (
    <I18nProvider
      language={loaderData.language}
      dictionary={loaderData.dictionary}
    >
      <main
        id="app-main-content"
        tabIndex={-1}
        dir={loaderData.direction}
        className="min-h-screen bg-muted/20 px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <AppLogo />
          {loaderData.unavailable ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  <h1>{copy.unavailable.title}</h1>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  {copy.unavailable.message}
                </p>
                <Button asChild variant="outline" className="min-h-11">
                  <Link to="/contact">
                    {loaderData.dictionary.common.actions.contactSupport}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : submissionReceipt ? (
            <Card>
              <CardHeader>
                <CheckCircle2Icon className="size-8 text-success" aria-hidden />
                <CardTitle>
                  <h1>
                    {
                      loaderData.dictionary.dashboard.documents.upload.messages
                        .processingStarted
                    }
                  </h1>
                </CardTitle>
                <CardDescription>{copy.acceptedNotice}</CardDescription>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-4 rounded-lg border border-border/60 p-4 text-sm">
                  <div>
                    <dt className="text-muted-foreground">
                      {loaderData.dictionary.common.form.name}
                    </dt>
                    <dd className="break-all font-medium">
                      {submissionReceipt.fileName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">
                      {loaderData.dictionary.common.reports.fields.generated}
                    </dt>
                    <dd>
                      {submissionReceipt.submittedAt
                        ? new Intl.DateTimeFormat(loaderData.language, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }).format(new Date(submissionReceipt.submittedAt))
                        : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">
                      {loaderData.dictionary.common.reports.fields.reference}
                    </dt>
                    <dd className="break-all font-mono">
                      {submissionReceipt.submissionReference ?? "—"}
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 text-muted-foreground text-sm">
                  {loaderData.dictionary.common.actions.close}
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <header className="flex flex-col gap-2">
                {/* i18n-scan-ignore-next-line -- product name */}
                <p className="font-semibold text-link text-sm">Polaris</p>{" "}
                <h1 className="font-semibold text-3xl tracking-tight">
                  {copy.title}
                </h1>
                <p className="max-w-2xl text-muted-foreground">{subtitle}</p>
              </header>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldCheckIcon className="size-5" aria-hidden />
                    {copy.agreement.title}
                  </CardTitle>
                  <CardDescription>
                    {copy.agreement.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-start gap-3">
                  <Checkbox
                    id="upload-agreement"
                    checked={agreementAccepted}
                    disabled={submissionCompleted}
                    onCheckedChange={(value) =>
                      setAgreementAccepted(value === true)
                    }
                  />
                  <label
                    htmlFor="upload-agreement"
                    className="text-sm leading-6"
                  >
                    {copy.agreement.checkboxLabel}
                  </label>
                </CardContent>
              </Card>
              <DocumentUploadPanel
                uploadEndpoint={endpoint}
                recoveredReportEndpoint={recoveredEndpoint}
                getAdditionalFormFields={additionalFields}
                disabled={!agreementAccepted || submissionCompleted}
                disabledMessage={
                  submissionCompleted
                    ? copy.unavailable.message
                    : copy.agreement.requiredMessage
                }
                onUploadComplete={setSubmissionReceipt}
                singleSubmission
                maxFileSizeMb={20}
                showFeatures={false}
                showDetailLinks={false}
                documentsBasePath=""
              />
            </>
          )}
        </div>
      </main>
    </I18nProvider>
  );
}

function formatPublicUploadSubtitle(template: string, caregiverName: string) {
  return template.replace("{caregiverName}", caregiverName);
}
