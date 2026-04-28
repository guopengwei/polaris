import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";

import { toCareRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { getUserThreads } from "~/lib/services/messaging.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    const { language } = await resolveRequestLanguage(request);
    throw new Response(
      getMergedDictionary(language).supportWorkspace.messages.errors[
        "patient-id-required"
      ],
      { status: 400 },
    );
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const userRole = toCareRole(user.role);
  const threads = await getUserThreads({
    userId: user.id,
    userRole,
    includeArchived: false,
  });
  const patientThread = threads.find(
    (thread) => thread.patientId === patientId,
  );

  if (patientThread) {
    return redirect(`/dashboard/messages?threadId=${patientThread.id}`);
  }

  return redirect("/dashboard/messages");
}

export default function SupportPatientMessagesRedirect() {
  return null;
}
