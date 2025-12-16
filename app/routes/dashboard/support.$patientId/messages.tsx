import type { Locale } from "date-fns";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { SendIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData } from "react-router";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import { Textarea } from "~/components/ui/textarea";
import { toCareRole } from "~/lib/constants/roles";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getDateFnsLocale } from "~/lib/i18n/date-fns";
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

const DEFAULT_CANNED_RESPONSES = [
  {
    label: "Follow-up needed",
    content:
      "Hi, I noticed this requires follow-up. Could you please provide more details?",
  },
  {
    label: "Documents reviewed",
    content:
      "I've reviewed your documents and everything looks good. Let me know if you have any questions.",
  },
  {
    label: "Appointment reminder",
    content:
      "This is a reminder about your upcoming appointment. Please confirm if you can make it.",
  },
  {
    label: "Thank you",
    content:
      "Thank you for sharing this information. I'll review it and get back to you soon.",
  },
] as const;

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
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
  const { language } = useI18n();
  const t = useTranslations().supportWorkspace?.messages;
  const sendFetcher = useFetcher<{ status?: string; error?: string }>();
  const [messageContent, setMessageContent] = useState("");
  const [selectedCanned, setSelectedCanned] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const cannedResponses = useMemo(() => {
    const canned = t?.cannedResponses;
    const defaults = DEFAULT_CANNED_RESPONSES;
    return [
      {
        label: canned?.followUp.label ?? defaults[0].label,
        content: canned?.followUp.content ?? defaults[0].content,
      },
      {
        label: canned?.documentsReviewed.label ?? defaults[1].label,
        content: canned?.documentsReviewed.content ?? defaults[1].content,
      },
      {
        label: canned?.appointmentReminder.label ?? defaults[2].label,
        content: canned?.appointmentReminder.content ?? defaults[2].content,
      },
      {
        label: canned?.thankYou.label ?? defaults[3].label,
        content: canned?.thankYou.content ?? defaults[3].content,
      },
    ];
  }, [t]);
  const dateFnsLocale = useMemo(() => getDateFnsLocale(language), [language]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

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
          <CardTitle className="text-lg">
            {t?.noThreadTitle ?? "Message thread"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-muted-foreground">
            {t?.noThreadDescription ??
              "No message thread exists with this patient yet. The thread will be created when you send your first message."}
          </p>
        </CardContent>
      </Card>
    );
  }

  const unreadCount =
    userRole === "patient"
      ? currentThread.unreadCountPatient
      : currentThread.unreadCountCaregiver;
  const conversationTitle = (
    t?.conversationTitleTemplate ?? "Conversation with {name}"
  ).replace("{name}", currentThread.patient.name);
  const unreadLabel = (t?.unreadBadgeTemplate ?? "{count} unread").replace(
    "{count}",
    String(unreadCount),
  );
  const emptyMessagesText =
    t?.emptyState ?? "No messages yet. Start the conversation below.";

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">{conversationTitle}</CardTitle>
              <p className="text-muted-foreground text-sm">
                {currentThread.caregiver.name}
              </p>
            </div>
            {unreadCount > 0 && <Badge variant="default">{unreadLabel}</Badge>}
          </div>
        </CardHeader>
        <Separator />
        <CardContent className="p-0">
          {/* Messages list */}
          <div className="max-h-96 space-y-3 overflow-y-auto p-4">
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
                          ? (t?.senderLabels.patient ?? "Patient")
                          : (t?.senderLabels.you ?? "You")}
                      </span>
                      <span>•</span>
                      <span>
                        {formatRelative(
                          message.createdAt,
                          t?.formatRelativeFallbacks,
                          dateFnsLocale,
                        )}
                      </span>
                      {isCurrentUser && (
                        <>
                          <span>•</span>
                          <span>
                            {isRead
                              ? (t?.statusLabels.read ?? "Read")
                              : (t?.statusLabels.sent ?? "Sent")}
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
                {t?.quickRepliesLabel ?? "Quick replies:"}
              </span>
              <Select value={selectedCanned} onValueChange={handleCannedSelect}>
                <SelectTrigger className="w-48">
                  <SelectValue
                    placeholder={
                      t?.quickRepliesPlaceholder ?? "Select template"
                    }
                  />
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
                placeholder={t?.textareaPlaceholder ?? "Type your message..."}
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
                  {sendFetcher.state !== "idle"
                    ? (t?.sending ?? "Sending...")
                    : (t?.send ?? "Send")}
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
  fallbacks?: { unknown?: string; recently?: string },
  locale?: Locale,
) {
  if (!value) return fallbacks?.unknown ?? "unknown";
  try {
    const date = value instanceof Date ? value : parseISO(value.toString());
    return formatDistanceToNowStrict(date, { addSuffix: true, locale });
  } catch {
    return fallbacks?.recently ?? "recently";
  }
}

function translateError(
  code: string | undefined,
  t?: ReturnType<typeof useTranslations>["supportWorkspace"]["messages"],
) {
  if (!code || !t?.errors) return code;
  const map = t.errors as Record<string, string | undefined>;
  return map[code] ?? code;
}
