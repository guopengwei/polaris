import { SendIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData } from "react-router";

import { PageHeader } from "~/components/layout/page-header";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader } from "~/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import { Textarea } from "~/components/ui/textarea";
import { useReducedMotion } from "~/hooks/use-reduced-motion";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { toCareRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import {
  logMessageSent,
  logMessagesRead,
  logWorkspaceView,
} from "~/lib/services/audit-log.server";
import type {
  Message,
  MessageThreadWithParticipants,
} from "~/lib/services/messaging.server";
import {
  getThreadMessages,
  getUserThreads,
  markMessagesAsRead,
  sendMessage,
} from "~/lib/services/messaging.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";

type LoaderData = {
  threads: MessageThreadWithParticipants[];
  currentThread: MessageThreadWithParticipants | null;
  messages: Message[];
  userId: string;
  userRole: "patient" | "caregiver";
  patientId: string;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response(null, { status: 400 });
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const userRole = toCareRole(user.role);

  // Get all threads for this caregiver
  const allThreads = await getUserThreads({
    userId: user.id,
    userRole,
    includeArchived: false,
  });

  // Filter threads for this specific patient
  const threads = allThreads.filter((t) => t.patientId === patientId);

  // Get the first thread or create one if needed
  const currentThread: MessageThreadWithParticipants | null =
    // biome-ignore lint/style/noNonNullAssertion: Safe - we check length before accessing
    threads.length > 0 ? threads[0]! : null;
  let messages: Message[] = [];

  if (currentThread) {
    messages = await getThreadMessages({
      threadId: currentThread.id,
      userId: user.id,
      limit: 100,
    });

    // Mark messages as read
    const markedCount = await markMessagesAsRead({
      threadId: currentThread.id,
      userId: user.id,
      userRole,
    });

    // Log messages read if any were marked
    if (markedCount > 0) {
      await logMessagesRead({
        actorId: user.id,
        patientId,
        threadId: currentThread.id,
        messageCount: markedCount,
      });
    }
  }

  // Log workspace view
  await logWorkspaceView({
    actorId: user.id,
    patientId,
    tab: "messages",
  });

  return data<LoaderData>({
    threads,
    currentThread,
    messages,
    userId: user.id,
    userRole,
    patientId,
  });
}

export async function action({ request, params }: ActionFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    return data({ error: "patient-id-required" }, { status: 400 });
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const formData = await request.formData();
  const intent = formData.get("_intent");

  if (intent === "send-message") {
    const threadId = formData.get("threadId");
    const content = formData.get("content");

    if (typeof threadId !== "string" || typeof content !== "string") {
      return data({ error: "invalid-request" }, { status: 400 });
    }

    if (content.trim().length === 0) {
      return data({ error: "content-required" }, { status: 400 });
    }

    const senderRole = toCareRole(user.role);
    const trimmedContent = content.trim();

    try {
      const message = await sendMessage({
        threadId,
        senderId: user.id,
        senderRole,
        content: trimmedContent,
      });

      // Log message sent
      await logMessageSent({
        actorId: user.id,
        patientId,
        messageId: message.id,
        threadId,
        messagePreview:
          trimmedContent.length > 50
            ? `${trimmedContent.slice(0, 50)}...`
            : trimmedContent,
      });

      return data({ status: "success" });
    } catch (error) {
      const message = error instanceof Error ? error.message : undefined;
      return data({ error: "send-failed", message }, { status: 400 });
    }
  }

  return data({ error: "invalid-action" }, { status: 400 });
}

export default function SupportPatientMessagesRoute() {
  const { currentThread, messages, userId, userRole } =
    useLoaderData<typeof loader>();
  const t = useTranslations().supportWorkspace.messages;
  const formatRelativeTime = useRelativeTimeFormatter();
  const sendFetcher = useFetcher<{ status?: string; error?: string }>();
  const [messageContent, setMessageContent] = useState("");
  const [selectedCanned, setSelectedCanned] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const cannedResponses = useMemo(() => {
    return [
      t.cannedResponses.followUp,
      t.cannedResponses.documentsReviewed,
      t.cannedResponses.appointmentReminder,
      t.cannedResponses.thankYou,
    ];
  }, [t.cannedResponses]);
  const prefersReducedMotion = useReducedMotion();

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messages.length === 0) {
      return;
    }
    messagesEndRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [messages.length, prefersReducedMotion]);

  // Clear form on successful send
  useEffect(() => {
    if (
      sendFetcher.state === "idle" &&
      sendFetcher.data?.status === "success"
    ) {
      setMessageContent("");
      setSelectedCanned("");
    }
  }, [sendFetcher.state, sendFetcher.data]);

  // Apply canned response
  const handleCannedSelect = (value: string) => {
    setSelectedCanned(value);
    const canned = cannedResponses.find((r) => r.label === value);
    if (canned) {
      setMessageContent(canned.content);
    }
  };

  if (!currentThread) {
    return (
      <Card>
        <CardHeader>
          <PageHeader
            as="h2"
            size="md"
            title={t.noThreadTitle}
            description={t.noThreadDescription}
          />
        </CardHeader>
      </Card>
    );
  }

  const unreadCount =
    userRole === "patient"
      ? currentThread.unreadCountPatient
      : currentThread.unreadCountCaregiver;
  const conversationTitle = formatTranslation(t.conversationTitleTemplate, {
    name: currentThread.patient.name,
  });
  const unreadLabel = formatTranslation(t.unreadBadgeTemplate, {
    count: unreadCount,
  });
  const emptyMessagesText = t.emptyState;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <Card className="flex min-h-0 flex-1 flex-col">
        <CardHeader>
          <PageHeader
            as="h2"
            size="md"
            title={conversationTitle}
            description={currentThread.caregiver.name}
            actions={
              unreadCount > 0 ? (
                <Badge variant="default">{unreadLabel}</Badge>
              ) : null
            }
          />
        </CardHeader>
        <Separator />
        <CardContent className="flex min-h-0 flex-1 flex-col p-0">
          {/* Messages list */}
          <div className="flex min-h-0 flex-1 flex-col space-y-3 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <p className="text-center text-muted-foreground text-sm">
                {emptyMessagesText}
              </p>
            ) : (
              messages.map((message) => {
                const isCurrentUser = message.senderId === userId;
                const isRead =
                  userRole === "patient"
                    ? message.readByPatient
                    : message.readByCaregiver;

                return (
                  <div
                    key={message.id}
                    className={`flex flex-col gap-1 ${
                      isCurrentUser ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg px-4 py-2 ${
                        isCurrentUser
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground text-xs">
                      <span>
                        {message.senderRole === "patient"
                          ? t.senderLabels.patient
                          : t.senderLabels.you}
                      </span>
                      <span>•</span>
                      <span>
                        {formatRelative(
                          message.createdAt,
                          t.formatRelativeFallbacks,
                          formatRelativeTime,
                        )}
                      </span>
                      {isCurrentUser && (
                        <>
                          <span>•</span>
                          <span>
                            {isRead ? t.statusLabels.read : t.statusLabels.sent}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <Separator />

          {/* Message composer */}
          <div className="space-y-3 p-4">
            {/* Canned responses */}
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">
                {t.quickRepliesLabel}
              </span>
              <Select value={selectedCanned} onValueChange={handleCannedSelect}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder={t.quickRepliesPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {cannedResponses.map((response) => (
                    <SelectItem key={response.label} value={response.label}>
                      {response.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <sendFetcher.Form method="post" className="space-y-2">
              <input type="hidden" name="_intent" value="send-message" />
              <input type="hidden" name="threadId" value={currentThread.id} />
              <Textarea
                name="content"
                placeholder={t.textareaPlaceholder}
                rows={3}
                value={messageContent}
                onChange={(e) => setMessageContent(e.currentTarget.value)}
                disabled={sendFetcher.state !== "idle"}
              />
              <div className="flex items-center justify-between">
                <div className="text-muted-foreground text-xs">
                  {sendFetcher.data?.error && (
                    <span className="text-destructive">
                      {translateError(sendFetcher.data.error, t)}
                    </span>
                  )}
                </div>
                <Button
                  type="submit"
                  size="sm"
                  disabled={
                    sendFetcher.state !== "idle" ||
                    messageContent.trim().length === 0
                  }
                >
                  <SendIcon className="mr-2 h-4 w-4" />
                  {sendFetcher.state !== "idle" ? t.sending : t.send}
                </Button>
              </div>
            </sendFetcher.Form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function formatRelative(
  value: Date | string | null | undefined,
  fallbacks: { unknown: string; recently: string },
  formatRelativeTime: (isoString: string) => string,
) {
  if (!value) return fallbacks.unknown;
  try {
    const dateString =
      value instanceof Date ? value.toISOString() : value.toString();
    return formatRelativeTime(dateString);
  } catch {
    return fallbacks.recently;
  }
}

function translateError(
  code: string | undefined,
  t: ReturnType<typeof useTranslations>["supportWorkspace"]["messages"],
) {
  if (!code) return code;
  const map = t.errors as Record<string, string | undefined>;
  return map[code] ?? code;
}
