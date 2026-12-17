import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data } from "react-router";

import { toCareRole } from "~/lib/constants/roles";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { supportPatientRoutes } from "~/lib/routes";
import {
  getThreadMessages,
  getUserThreads,
  type Message,
} from "~/lib/services/messaging.server";
import { requirePatientWorkspaceCapability } from "~/lib/services/patient-workspace-access-request.server";
import MessagesRoute, {
  type MessagesLoaderData,
  action as messagesAction,
} from "~/routes/dashboard/messages";

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = await requirePatientId(request, params.patientId);
  const access = await requirePatientWorkspaceCapability(
    request,
    patientId,
    "message.read",
  );
  const userRole = toCareRole(access.actor.role);
  const url = new URL(request.url);
  const includeArchived = url.searchParams.get("includeArchived") === "true";
  const requestedThreadId = url.searchParams.get("threadId");

  const allThreads = (
    await getUserThreads({
      userId: access.actor.id,
      userRole,
      includeArchived: true,
    })
  ).filter((thread) => thread.patientId === patientId);
  const threads = allThreads.filter(
    (thread) =>
      includeArchived ===
      Boolean(
        userRole === "patient"
          ? thread.archivedByPatient
          : thread.archivedByCaregiver,
      ),
  );
  const currentThread = requestedThreadId
    ? allThreads.find((thread) => thread.id === requestedThreadId)
    : url.searchParams.get("view") === "threads"
      ? undefined
      : threads[0];

  let messages: Message[] | undefined;
  let unreadCount = 0;
  if (currentThread) {
    unreadCount = currentThread.unreadCountCaregiver;
    messages = await getThreadMessages({
      threadId: currentThread.id,
      userId: access.actor.id,
      limit: 100,
    });
  }

  return data<MessagesLoaderData>({
    threads,
    currentThread,
    messages,
    unreadCount,
    userRole,
    userId: access.actor.id,
    includeArchived,
    canonicalRoute: supportPatientRoutes.messages(patientId),
    canWriteMessages: access.capabilities["message.write"],
  });
}

export async function action(args: ActionFunctionArgs) {
  const patientId = await requirePatientId(args.request, args.params.patientId);
  await requirePatientWorkspaceCapability(
    args.request,
    patientId,
    "message.write",
  );
  return messagesAction(args);
}

export default function SupportPatientMessages({
  loaderData,
}: {
  loaderData: MessagesLoaderData;
}) {
  return <MessagesRoute loaderData={loaderData} />;
}

async function requirePatientId(request: Request, patientId?: string) {
  if (patientId) return patientId;
  const { language } = await resolveRequestLanguage(request);
  throw new Response(
    getMergedDictionary(language).supportWorkspace.messages.errors[
      "patient-id-required"
    ],
    { status: 400 },
  );
}
