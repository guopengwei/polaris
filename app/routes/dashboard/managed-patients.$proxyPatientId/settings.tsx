import { eq } from "drizzle-orm";
import {
  data,
  Form,
  href,
  Link,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
} from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { patientProfiles } from "~/lib/database/schema";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  deleteProxyPatient,
  getProxyPatientName,
} from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/settings";

type LoaderData = {
  proxyPatientId: string;
  proxyPatient: {
    id: string;
    name: string;
  };
  profile: {
    preferredName: string | null;
    dateOfBirth: string | null;
    primaryDiagnosis: string | null;
    diagnosisStage: string | null;
  } | null;
};

type ActionData = {
  error?: string;
};

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: LoaderData | undefined,
  ) => {
    const proxyPatientId = loaderData?.proxyPatientId;
    const to = proxyPatientId
      ? href("/dashboard/proxy/:proxyPatientId/settings", { proxyPatientId })
      : href("/dashboard/caregiver/overview");

    return {
      label: t("dashboard.caregiver.proxy.settingsTitle"),
      to,
    };
  },
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw redirect("/dashboard/caregiver/overview");
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const proxyPatientId = params.proxyPatientId;

  if (!proxyPatientId) {
    throw new Response(uiCopy.common.messages.invalidRequest, { status: 400 });
  }

  // Ownership already validated by the parent layout loader via resolveProxyContext.

  const [profile, proxyPatientName] = await Promise.all([
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, proxyPatientId),
      columns: {
        preferredName: true,
        dateOfBirth: true,
        primaryDiagnosis: true,
        diagnosisStage: true,
      },
    }),
    getProxyPatientName(proxyPatientId),
  ]);

  return data<LoaderData>({
    proxyPatientId,
    proxyPatient: {
      id: proxyPatientId,
      name: proxyPatientName ?? proxyPatientId,
    },
    profile: profile ?? null,
  });
}

export async function action({ request, params }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw redirect("/dashboard/caregiver/overview");
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const proxyPatientId = params.proxyPatientId;

  if (!proxyPatientId) {
    return data<ActionData>(
      { error: uiCopy.common.messages.invalidRequest },
      { status: 400 },
    );
  }

  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent !== "delete-proxy-patient") {
    return data<ActionData>(
      { error: uiCopy.common.messages.invalidRequest },
      { status: 400 },
    );
  }

  await deleteProxyPatient(user.id, proxyPatientId);
  return redirect(href("/dashboard/caregiver/overview"));
}

export default function ProxyPatientSettingsRoute() {
  const { dashboard: t } = useTranslations();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const { proxyPatient, profile } = useLoaderData<typeof loader>();

  const proxyT = t.caregiver.proxy;
  const displayName =
    profile?.preferredName?.trim() || proxyPatient.name || proxyPatient.id;
  const isDeleting =
    navigation.state !== "idle" &&
    navigation.formData?.get("intent") === "delete-proxy-patient";

  const rows: Array<{ label: string; value: string }> = [
    { label: proxyT.nameLabel, value: displayName },
    {
      label: proxyT.dateOfBirthLabel,
      value: profile?.dateOfBirth?.trim() || "—",
    },
    {
      label: proxyT.primaryDiagnosisLabel,
      value: profile?.primaryDiagnosis?.trim() || "—",
    },
    {
      label: proxyT.diagnosisStageLabel,
      value: profile?.diagnosisStage?.trim() || "—",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        as="h2"
        size="md"
        title={proxyT.settingsTitle}
        description={formatTranslation(proxyT.managingBanner, {
          patientName: displayName,
        })}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to={href("/dashboard/caregiver/overview")}>
              {proxyT.backToOverview}
            </Link>
          </Button>
        }
      />

      {actionData?.error ? (
        <Alert variant="destructive">
          <AlertDescription>{actionData.error}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{proxyT.settingsTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            {rows.map((row) => (
              <div key={row.label} className="space-y-1 rounded-md border p-3">
                <dt className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
                  {row.label}
                </dt>
                <dd className="break-words text-sm">{row.value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-destructive">
            {proxyT.deleteButton}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground text-sm">
            {proxyT.deleteConfirm}
          </p>
          <Form
            method="post"
            onSubmit={(event) => {
              if (typeof window === "undefined") return;
              const confirmed = window.confirm(proxyT.deleteConfirm);
              if (!confirmed) {
                event.preventDefault();
              }
            }}
          >
            <input type="hidden" name="intent" value="delete-proxy-patient" />
            <Button type="submit" variant="destructive" disabled={isDeleting}>
              {proxyT.deleteButton}
            </Button>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
