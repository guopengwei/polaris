import { parseWithZod } from "@conform-to/zod/v3";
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
import { DeferredProxyPatientProfileForm as ProxyPatientProfileForm } from "~/components/caregiver/proxy/deferred-proxy-patient-profile-form";
import { PageHeader } from "~/components/layout/page-header";
import { Alert, AlertDescription } from "~/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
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
  resolveProxyContext,
  updateProxyPatientProfile,
  updateProxyPatientProfileSchema,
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
  submission?: unknown;
};

const UPDATE_OPTIONAL_FIELDS = [
  "dateOfBirth",
  "primaryDiagnosis",
  "diagnosisStage",
] as const;

export const handle = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: LoaderData | undefined,
  ) => {
    const proxyPatientId = loaderData?.proxyPatientId;
    const to = proxyPatientId
      ? href("/dashboard/managed-patients/:proxyPatientId/settings", {
          proxyPatientId,
        })
      : href("/dashboard/support");

    return {
      label: t("dashboard.caregiver.proxy.settingsTitle"),
      to,
    };
  },
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw redirect("/dashboard/support");
  }

  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const proxyPatientId = params.proxyPatientId;

  if (!proxyPatientId) {
    throw new Response(uiCopy.common.messages.invalidRequest, { status: 400 });
  }

  const { proxyPatient } = await resolveProxyContext(user.id, proxyPatientId);
  const patientId = proxyPatient.id;

  const [profile, proxyPatientName] = await Promise.all([
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
      columns: {
        preferredName: true,
        dateOfBirth: true,
        primaryDiagnosis: true,
        diagnosisStage: true,
      },
    }),
    getProxyPatientName(patientId),
  ]);

  return data<LoaderData>({
    proxyPatientId,
    proxyPatient: {
      id: patientId,
      name: proxyPatientName ?? patientId,
    },
    profile: profile ?? null,
  });
}

export async function action({ request, params }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  if (!isCaregiverRole(user.role)) {
    throw redirect("/dashboard/support");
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

  if (intent === "delete-proxy-patient") {
    await deleteProxyPatient(user.id, proxyPatientId);
    return redirect(href("/dashboard/support"));
  }

  if (intent === "update-proxy-patient-profile") {
    normalizeUpdateFormData(formData);

    const submission = parseWithZod(formData, {
      schema: updateProxyPatientProfileSchema,
    });

    if (submission.status !== "success") {
      return data<ActionData>(
        {
          error: uiCopy.common.messages.invalidRequest,
          submission: submission.reply(),
        },
        { status: 400 },
      );
    }

    await updateProxyPatientProfile({
      caregiverId: user.id,
      proxyPatientId,
      name: submission.value.name,
      dateOfBirth: submission.value.dateOfBirth,
      primaryDiagnosis: submission.value.primaryDiagnosis,
      diagnosisStage: submission.value.diagnosisStage,
    });

    return redirect(getSafeReturnTo(formData.get("returnTo"), proxyPatientId));
  }

  return data<ActionData>(
    { error: uiCopy.common.messages.invalidRequest },
    { status: 400 },
  );
}

function normalizeUpdateFormData(formData: FormData) {
  for (const field of UPDATE_OPTIONAL_FIELDS) {
    const value = formData.get(field);
    if (typeof value !== "string") continue;

    const trimmed = value.trim();
    if (!trimmed) {
      formData.delete(field);
      continue;
    }

    formData.set(field, trimmed);
  }

  const name = formData.get("name");
  if (typeof name === "string") {
    formData.set("name", name.trim());
  }
}

function getSafeReturnTo(
  value: FormDataEntryValue | null,
  proxyPatientId: string,
) {
  if (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//")
  ) {
    return value;
  }

  return href("/dashboard/managed-patients/:proxyPatientId/settings", {
    proxyPatientId,
  });
}

export default function ProxyPatientSettingsRoute() {
  const { common, dashboard: t } = useTranslations();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const { proxyPatient, profile } = useLoaderData<typeof loader>();

  const proxyT = t.caregiver.proxy;
  const displayName =
    profile?.preferredName?.trim() || proxyPatient.name || proxyPatient.id;
  const isDeleting =
    navigation.state !== "idle" &&
    navigation.formData?.get("intent") === "delete-proxy-patient";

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
            <Link to={href("/dashboard/support")}>{proxyT.backToOverview}</Link>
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
          <ProxyPatientProfileForm
            values={{
              name: displayName,
              dateOfBirth: profile?.dateOfBirth ?? null,
              primaryDiagnosis: profile?.primaryDiagnosis ?? null,
              diagnosisStage: profile?.diagnosisStage ?? null,
            }}
          />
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
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="destructive" disabled={isDeleting}>
                {proxyT.deleteButton}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{proxyT.deleteButton}</AlertDialogTitle>
                <AlertDialogDescription>
                  {proxyT.deleteConfirm}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{common.actions.cancel}</AlertDialogCancel>
                <Form method="post">
                  <input
                    type="hidden"
                    name="intent"
                    value="delete-proxy-patient"
                  />
                  <AlertDialogAction asChild>
                    <Button type="submit" variant="destructive">
                      {proxyT.deleteButton}
                    </Button>
                  </AlertDialogAction>
                </Form>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </div>
  );
}
