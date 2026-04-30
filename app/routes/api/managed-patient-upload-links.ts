import { data } from "react-router";
import { isCaregiverRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  createOrGetManagedPatientUploadLink,
  revokeManagedPatientUploadLink,
} from "~/lib/services/managed-patient-upload-link.server";
import { resolveProxyContext } from "~/lib/services/proxy-patient.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/managed-patient-upload-links";

type ActionData =
  | {
      status: "success";
      message: string;
      link?: Awaited<ReturnType<typeof createOrGetManagedPatientUploadLink>>;
    }
  | {
      status: "error";
      message: string;
    };

type UploadLinkToastCopy = {
  created: string;
  revoked: string;
};

export async function action({ request, context }: Route.ActionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const toasts = getUploadLinkToastCopy(uiCopy);

  if (!isCaregiverRole(user.role)) {
    return data<ActionData>(
      { status: "error", message: uiCopy.common.messages.forbidden },
      { status: 403 },
    );
  }

  if (request.method.toUpperCase() !== "POST") {
    return data<ActionData>(
      { status: "error", message: uiCopy.common.messages.methodNotAllowed },
      { status: 405 },
    );
  }

  const formData = await request.formData();
  const intent = formData.get("intent");
  const proxyPatientId = formData.get("proxyPatientId");
  if (typeof proxyPatientId !== "string" || !proxyPatientId.trim()) {
    return data<ActionData>(
      { status: "error", message: uiCopy.common.messages.patientIdRequired },
      { status: 400 },
    );
  }

  const { proxyPatient } = await resolveProxyContext(
    user.id,
    proxyPatientId.trim(),
  );
  const origin = new URL(request.url).origin;

  if (intent === "create") {
    const link = await createOrGetManagedPatientUploadLink({
      caregiverId: user.id,
      patientId: proxyPatient.id,
      env: context.cloudflare.env,
      origin,
    });

    return data<ActionData>({
      status: "success",
      message: toasts.created,
      link,
    });
  }

  if (intent === "revoke") {
    const linkId = formData.get("linkId");
    if (typeof linkId !== "string" || !linkId.trim()) {
      return data<ActionData>(
        { status: "error", message: uiCopy.common.messages.invalidRequest },
        { status: 400 },
      );
    }

    await revokeManagedPatientUploadLink({
      caregiverId: user.id,
      patientId: proxyPatient.id,
      linkId: linkId.trim(),
    });

    return data<ActionData>({
      status: "success",
      message: toasts.revoked,
    });
  }

  return data<ActionData>(
    { status: "error", message: uiCopy.common.messages.invalidAction },
    { status: 400 },
  );
}

function getUploadLinkToastCopy(
  uiCopy: ReturnType<typeof getMergedDictionary>,
) {
  const caregiverCopy = uiCopy.dashboard.caregiver as {
    uploadLinks?: {
      toasts?: Partial<UploadLinkToastCopy>;
    };
  };
  return {
    created:
      caregiverCopy.uploadLinks?.toasts?.created ??
      "Upload link is ready to share.",
    revoked:
      caregiverCopy.uploadLinks?.toasts?.revoked ?? "Upload link revoked.",
  };
}
