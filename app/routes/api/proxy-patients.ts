import { parseWithZod } from "@conform-to/zod/v3";
import { data, redirect } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { managedPatientRoutes } from "~/lib/routes";
import {
  createProxyPatient,
  createProxyPatientSchema,
  MAX_PROXY_PATIENTS_PER_CAREGIVER,
} from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/proxy-patients";

type ActionData = {
  status: "error";
  submission?: unknown;
  message?: string;
};

const OPTIONAL_FIELDS = [
  "dateOfBirth",
  "primaryDiagnosis",
  "diagnosisStage",
  "preferredLanguage",
] as const;

function normalizeCreateFormData(formData: FormData) {
  for (const field of OPTIONAL_FIELDS) {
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

export async function action({ request }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const proxyT = uiCopy.dashboard.caregiver.proxy;

  if (!isCaregiverRole(user.role)) {
    return data<ActionData>(
      {
        status: "error",
        message: uiCopy.common.messages.forbidden,
      },
      { status: 403 },
    );
  }

  const formData = await request.formData();
  if (formData.get("intent") !== "create") {
    return data<ActionData>(
      {
        status: "error",
        message: uiCopy.common.messages.invalidAction,
      },
      { status: 400 },
    );
  }

  normalizeCreateFormData(formData);

  const submission = parseWithZod(formData, {
    schema: createProxyPatientSchema,
  });

  if (submission.status !== "success") {
    return data<ActionData>(
      {
        status: "error",
        submission: submission.reply(),
      },
      { status: 400 },
    );
  }

  try {
    const proxyPatientId = await createProxyPatient({
      caregiverId: user.id,
      name: submission.value.name,
      dateOfBirth: submission.value.dateOfBirth,
      primaryDiagnosis: submission.value.primaryDiagnosis,
      diagnosisStage: submission.value.diagnosisStage,
      preferredLanguage: submission.value.preferredLanguage ?? undefined,
    });

    return redirect(managedPatientRoutes.documents(proxyPatientId));
  } catch (error) {
    if (error instanceof Response && error.status === 429) {
      return data<ActionData>(
        {
          status: "error",
          submission: submission.reply({
            formErrors: [
              proxyT.maxReached.replace(
                "{max}",
                String(MAX_PROXY_PATIENTS_PER_CAREGIVER),
              ),
            ],
          }),
        },
        { status: 429 },
      );
    }

    throw error;
  }
}
