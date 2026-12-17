import { and, eq } from "drizzle-orm";
import {
  AlertTriangleIcon,
  ArchiveIcon,
  MenuIcon,
  MessageSquareIcon,
  PlusIcon,
  RefreshCwIcon,
  SparklesIcon,
  SquareIcon,
  Trash2Icon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  Form,
  NavLink,
  redirect,
  useNavigate,
  useRevalidator,
  useRouteLoaderData,
} from "react-router";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "~/components/ai-elements/conversation";
import { Message, MessageContent } from "~/components/ai-elements/message";
import { MessageResponse } from "~/components/ai-elements/response";
import { Suggestion, Suggestions } from "~/components/ai-elements/suggestion";
import {
  DASHBOARD_SPLIT_PANE_CLASS_NAME,
  DashboardPage,
} from "~/components/layout/dashboard-shell";
import { PageHeader } from "~/components/layout/page-header";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet";
import { useAssistantScope } from "~/hooks/use-assistant-scope";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { handleAssistantComposerKeyDown } from "~/lib/assistant/composer-keyboard";
import { getAssistantMessageContentClassName } from "~/lib/assistant/message-styles";
import { isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { documents } from "~/lib/database/schema";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import {
  type AssistantPromptSuggestion,
  type AssistantSnapshotSignals,
  type AssistantThreadSummary,
  type AssistantWorkspaceContext,
  archiveAssistantSession,
  createAssistantSessionRecord,
  deleteAssistantSession,
  ensureAssistantSession,
  extractAssistantSnapshotSignals,
  findNextTimelineEvent,
  generatePromptSuggestions,
  getAssistantThreadMessages,
  listAssistantThreads,
  slugifyId,
} from "~/lib/services/assistant-workspace.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { showToast } from "~/lib/toast.client";
import { cn } from "~/lib/utils";
import { requireUser } from "~/middlewares/auth-guard";

type DashboardLayoutLoaderData = {
  assistant: {
    active: boolean;
    lastSessionAt: string | null;
    promptsThisWeek: number;
    responsesThisWeek: number;
  } | null;
};

export const ASSISTANT_INITIAL_RESPONSE_DEADLINE_MS = 45_000;
export const ASSISTANT_STREAM_IDLE_DEADLINE_MS = 30_000;

type AssistantWorkspaceInsights = {
  flaggedBiomarkers: number;
  upcomingEvent: {
    id: string;
    title: string;
    eventDate: string;
  } | null;
  latestDocument: {
    id: string;
    title: string | null;
    status: string;
    uploadedAt: string | null;
  } | null;
};

type LoaderData = {
  threads: AssistantThreadSummary[];
  activeSessionId: string | null;
  messages: Array<{
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    createdAt: string;
    tokenEstimate: number | null;
    responseState?: "complete" | "incomplete";
    operationId?: string;
  }>;
  suggestions: AssistantPromptSuggestion[];
  insights: AssistantWorkspaceInsights;
  userName: string;
  metaTitle: string;
};

type SnapshotRecord = Awaited<ReturnType<typeof ensureLatestSnapshot>>;

const ASSISTANT_ROUTE = "/dashboard/assistant" as const;

function getAssistantBasePath(proxyPatientId?: string | null) {
  return proxyPatientId
    ? `/dashboard/managed-patients/${proxyPatientId}/assistant`
    : ASSISTANT_ROUTE;
}

function getAssistantSessionPath(
  sessionId?: string | null,
  options?: { proxyPatientId?: string | null; basePath?: string },
) {
  const basePath =
    options?.basePath ?? getAssistantBasePath(options?.proxyPatientId);
  if (!sessionId) return basePath;
  return `${basePath}?sessionId=${sessionId}`;
}

export const meta: MetaFunction<typeof loader> = ({ data, matches }) => {
  const fallbackTitle =
    getMetaDictionary(matches)?.dashboard?.assistant?.metaTitle;
  return pageTitle(data?.metaTitle ?? fallbackTitle);
};

export const handle = {
  // Accepts `t` translator from layout like other routes
  breadcrumb: (t: (key: string) => string) => ({
    label: t("dashboard.assistant.breadcrumb"),
    to: ASSISTANT_ROUTE,
  }),
};

export async function loader({
  request,
  context: _context,
}: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const url = new URL(request.url);
  const requestedSessionId = url.searchParams.get("sessionId");
  const language = await resolveEffectiveAiLanguage({ request, user });
  const t = getMergedDictionary(language).dashboard.assistant;
  const metaTitle = t.metaTitle;

  const ensuredSession = await ensureAssistantSession(user.id, {
    actorId: user.id,
    actorRole: "patient",
    language,
  });
  const [threads, snapshot] = await Promise.all([
    listAssistantThreads(user.id, {
      language,
      access: { actorId: user.id, actorRole: "patient" },
      copy: {
        threadFallbackTitle: t.threadFallbackTitle,
        sessionFromTemplate: t.sessionFromTemplate,
      },
    }),
    ensureLatestSnapshot(db, user.id),
  ]);

  const assistantContext: AssistantWorkspaceContext = {
    summary: snapshot?.summary ?? null,
  };

  const suggestions = generatePromptSuggestions(
    assistantContext,
    "patient",
    language,
  );
  const snapshotSignals = extractAssistantSnapshotSignals(
    assistantContext.summary,
  );
  const insights = await buildAssistantInsights({
    patientId: user.id,
    snapshot,
    signals: snapshotSignals,
  });

  const defaultSessionId =
    requestedSessionId &&
    threads.some((thread) => thread.id === requestedSessionId)
      ? requestedSessionId
      : ensuredSession.id;

  const activeSessionId =
    threads.find((thread) => thread.id === defaultSessionId)?.id ??
    threads.at(0)?.id ??
    ensuredSession.id;

  const messages = activeSessionId
    ? await getAssistantThreadMessages(user.id, activeSessionId, {
        limit: 200,
        access: { actorId: user.id, actorRole: "patient" },
      })
    : [];

  return data<LoaderData>({
    threads,
    activeSessionId,
    messages,
    suggestions,
    insights,
    userName: user.name,
    metaTitle,
  });
}

export async function action({
  request,
  context: _context,
}: ActionFunctionArgs) {
  const { user } = await requireUser(request);

  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/support");
  }
  const formData = await request.formData();
  const intent = String(formData.get("_intent") ?? "");
  const language = await resolveEffectiveAiLanguage({ request, user });
  const t = getMergedDictionary(language).dashboard.assistant;

  if (intent === "create-session") {
    const session = await createAssistantSessionRecord(user.id, {
      actorId: user.id,
      actorRole: "patient",
      language,
    });
    return redirect(getAssistantSessionPath(session.id));
  }

  if (intent === "archive-session") {
    const sessionId = String(formData.get("sessionId") ?? "");
    if (!sessionId) {
      return data(
        {
          error: t.actions.missingSessionId,
        },
        { status: 400 },
      );
    }
    await archiveAssistantSession(user.id, sessionId, {
      actorId: user.id,
      actorRole: "patient",
    });
    return redirect(ASSISTANT_ROUTE);
  }

  if (intent === "delete-session") {
    const sessionId = formData.get("sessionId");
    if (typeof sessionId !== "string" || !sessionId) {
      return data({ error: t.actions.missingSessionId }, { status: 400 });
    }
    await deleteAssistantSession(user.id, sessionId, {
      actorId: user.id,
      actorRole: "patient",
    });
    return redirect(ASSISTANT_ROUTE);
  }

  return data(
    {
      error: t.actions.unsupportedAction,
    },
    { status: 400 },
  );
}

type AssistantRouteComponentProps = {
  loaderData: LoaderData;
};

export default function AssistantWorkspaceRoute({
  loaderData,
}: AssistantRouteComponentProps) {
  const { patientId } = useAssistantScope();
  return (
    <SessionWorkspace
      key={JSON.stringify([patientId, loaderData.activeSessionId])}
      loaderData={loaderData}
    />
  );
}

function SessionWorkspace({ loaderData }: AssistantRouteComponentProps) {
  const { patientId, basePath } = useAssistantScope();
  const proxyPatientId = patientId;
  const {
    threads,
    activeSessionId,
    messages: initialMessages,
    suggestions,
    insights,
    userName,
  } = loaderData;

  const t = useTranslations().dashboard.assistant;
  const regenerateLabel =
    useTranslations().supportWorkspace.summary.clinicalSummary.regenerate;
  const uiStrings = useTranslations().common.assistant.ui;
  const quickPromptsLabel = uiStrings.quickPrompts;
  const thinkingLabel = uiStrings.thinking;
  const sendLabel = uiStrings.send;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>("routes/dashboard/layout") ??
    null;

  const activeThread =
    threads.find((thread) => thread.id === activeSessionId) ?? null;

  type ChatMessage = {
    id: string;
    role: "user" | "assistant";
    parts: Array<{ type: "text"; text: string }>;
    responseState?: "complete" | "streaming" | "incomplete";
  };

  type ChatStatus = "idle" | "submitted" | "streaming";
  type SendIssue = {
    kind: "failed" | "incomplete";
    prompt: string;
    assistantMessageId?: string;
    operationId: string;
    confirmed?: boolean;
    pending?: boolean;
  };

  // Convert initial messages (filter out system messages)
  const convertedInitialMessages: ChatMessage[] = useMemo(() => {
    return initialMessages
      .filter((msg) => msg.role !== "system")
      .map((msg) => ({
        id: msg.id,
        role: msg.role as "user" | "assistant",
        parts: [{ type: "text" as const, text: msg.content }],
        responseState:
          msg.role === "assistant"
            ? (msg.responseState ?? "incomplete")
            : undefined,
      }));
  }, [initialMessages]);

  // Manage input state locally
  const [input, setInput] = useState("");

  const [messages, setMessages] = useState<ChatMessage[]>(
    convertedInitialMessages,
  );
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [sendIssue, setSendIssue] = useState<SendIssue | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const abortReasonRef = useRef<
    "user" | "reset" | "initial-timeout" | "idle-timeout" | null
  >(null);

  const appliedRows = useRef<typeof initialMessages | null>(null);
  useEffect(() => {
    if (appliedRows.current === initialMessages || abortControllerRef.current)
      return;
    appliedRows.current = initialMessages;
    // A background revalidation must not erase an unsent draft or a retry key.
    const last = initialMessages.at(-1);
    if (
      sendIssue &&
      !initialMessages.some(
        (row) =>
          row.role === "assistant" && row.operationId === sendIssue.operationId,
      )
    )
      return;
    setMessages(convertedInitialMessages);
    const prompt = initialMessages.find(
      (row) => row.role === "user" && row.operationId === last?.operationId,
    );
    if (
      prompt &&
      last?.operationId &&
      (last.role === "user" || last.responseState === "incomplete")
    ) {
      setSendIssue({
        kind: "incomplete",
        operationId: last.operationId,
        prompt: prompt.content,
        pending: last.role === "user",
        confirmed: last.role === "assistant",
        assistantMessageId: last.role === "assistant" ? last.id : undefined,
      });
    } else setSendIssue(null);
  }, [convertedInitialMessages, initialMessages, sendIssue]);

  useEffect(
    () => () => {
      const controller = abortControllerRef.current;
      if (controller) {
        abortReasonRef.current = "reset";
        abortControllerRef.current = null;
        controller.abort();
      }
    },
    [],
  );

  // Ensure input has a default value to prevent undefined errors
  const safeInput = input ?? "";

  useEffect(() => {
    if (!activeThread && threads.length > 0) {
      const fallbackId = threads[0]?.id;
      if (fallbackId) {
        navigate(
          getAssistantSessionPath(fallbackId, {
            proxyPatientId,
          }),
          {
            replace: true,
          },
        );
      }
    }
  }, [activeThread, navigate, proxyPatientId, threads]);

  const assistantStats = layoutData?.assistant ?? null;
  const isStreaming = status === "streaming";
  const isBusy = status !== "idle";
  const streamingAssistantMessageId = useMemo(() => {
    if (!isStreaming) {
      return null;
    }

    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index];
      if (message?.role === "assistant") {
        return message.id;
      }
    }

    return null;
  }, [isStreaming, messages]);

  const sendPrompt = useCallback(
    async (prompt: string, retry?: SendIssue) => {
      const trimmed = prompt.trim();
      if (!trimmed) {
        return;
      }

      if (!activeSessionId) {
        void showToast("error", t.toasts.selectConversation);
        return;
      }

      if (status !== "idle" || abortControllerRef.current) {
        void showToast("info", t.toasts.waitStreaming);
        return;
      }

      const makeId = () => {
        if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
          return crypto.randomUUID();
        }
        return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      };

      const userMessageId = retry?.operationId ?? makeId();
      const issue = {
        prompt: trimmed,
        operationId: userMessageId,
        assistantMessageId: retry?.assistantMessageId,
      };
      setSendIssue(null);
      if (!retry) {
        setMessages((previous) => [
          ...previous,
          {
            id: userMessageId,
            role: "user",
            parts: [{ type: "text" as const, text: trimmed }],
          },
        ]);
      }
      setStatus("submitted");

      const controller = new AbortController();
      abortControllerRef.current = controller;
      abortReasonRef.current = null;
      let assistantMessageId: string | null = null;
      let assistantText = "";
      let responseDeadline: ReturnType<typeof setTimeout> | null = null;

      const clearResponseDeadline = () => {
        if (responseDeadline !== null) {
          clearTimeout(responseDeadline);
          responseDeadline = null;
        }
      };

      const armResponseDeadline = (
        delay: number,
        reason: "initial-timeout" | "idle-timeout",
      ) => {
        clearResponseDeadline();
        responseDeadline = setTimeout(() => {
          responseDeadline = null;
          if (
            abortControllerRef.current !== controller ||
            controller.signal.aborted
          ) {
            return;
          }
          abortReasonRef.current = reason;
          controller.abort();
        }, delay);
      };

      const restoreDraft = () => {
        setInput((current) => (current.trim() ? current : trimmed));
      };

      const markIncompleteResponse = () => {
        if (!assistantMessageId) {
          return;
        }
        setMessages((previous) =>
          previous.map((message) =>
            message.id === assistantMessageId
              ? { ...message, responseState: "incomplete" as const }
              : message,
          ),
        );
      };

      armResponseDeadline(
        ASSISTANT_INITIAL_RESPONSE_DEADLINE_MS,
        "initial-timeout",
      );

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sessionId: activeSessionId,
            messages: [
              {
                id: userMessageId,
                role: "user",
                parts: [{ type: "text", text: trimmed }],
              },
            ],
            patientId: proxyPatientId ?? undefined,
          }),
          signal: controller.signal,
        });

        if (abortControllerRef.current !== controller) return;
        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as {
            error?: string;
            code?: string;
          } | null;
          if (abortControllerRef.current !== controller) return;
          const pending = payload?.code === "assistant_operation_pending";
          setSendIssue({
            ...issue,
            kind:
              pending || retry?.assistantMessageId ? "incomplete" : "failed",
            pending,
          });
          restoreDraft();
          if (!pending)
            void showToast("error", payload?.error ?? t.toasts.sendFailed);
          return;
        }

        let frameScheduled = false;
        const writeResponse = (
          responseState: "streaming" | "complete" | "incomplete",
        ) => {
          const id = assistantMessageId;
          if (!id || abortControllerRef.current !== controller) return;
          const message: ChatMessage = {
            id,
            role: "assistant",
            parts: [{ type: "text", text: assistantText }],
            responseState,
          };
          setMessages((previous) => [
            ...previous.filter(
              (item) => item.id !== id && item.id !== retry?.assistantMessageId,
            ),
            message,
          ]);
        };
        // Decode only when a prompt has a successful response.
        const { readAssistantTurn } = await import(
          "~/lib/assistant/turn-stream"
        );
        if (
          controller.signal.aborted ||
          controller !== abortControllerRef.current
        )
          throw new DOMException("Aborted", "AbortError");
        const terminal = await readAssistantTurn(
          response,
          userMessageId,
          (chunk) => {
            if (
              controller.signal.aborted ||
              controller !== abortControllerRef.current
            )
              return;
            armResponseDeadline(
              ASSISTANT_STREAM_IDLE_DEADLINE_MS,
              "idle-timeout",
            );
            assistantText += chunk;
            if (!assistantMessageId) {
              assistantMessageId = makeId();
              setStatus("streaming");
              writeResponse("streaming");
            } else if (!frameScheduled) {
              frameScheduled = true;
              requestAnimationFrame(() => {
                frameScheduled = false;
                writeResponse("streaming");
              });
            }
          },
        );
        if (controller.signal.aborted)
          throw new DOMException("Aborted", "AbortError");
        if (abortControllerRef.current !== controller) return;
        writeResponse(terminal);
        if (terminal === "incomplete" || !assistantText.trim()) {
          setSendIssue({
            ...issue,
            kind: "incomplete",
            confirmed: true,
            assistantMessageId: assistantMessageId ?? issue.assistantMessageId,
          });
          return;
        }
        void revalidator.revalidate();
      } catch {
        if (abortControllerRef.current !== controller) return;
        const stopped = abortReasonRef.current === "user";
        markIncompleteResponse();
        const partialId = assistantMessageId ?? issue.assistantMessageId;
        setSendIssue({
          ...issue,
          kind: stopped || partialId ? "incomplete" : "failed",
          assistantMessageId: partialId,
        });
        if (!partialId || abortReasonRef.current === "idle-timeout")
          restoreDraft();
        if (!stopped) void showToast("error", t.toasts.sendFailed);
      } finally {
        clearResponseDeadline();
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          abortReasonRef.current = null;
          setStatus("idle");
        }
      }
    },
    [
      activeSessionId,
      status,
      proxyPatientId,
      revalidator,
      t.toasts.selectConversation,
      t.toasts.sendFailed,
      t.toasts.waitStreaming,
    ],
  );

  const handleSuggestion = useCallback(
    (prompt: string) => {
      if (!isBusy) {
        setInput(prompt);
      }
    },
    [isBusy],
  );

  const handleStop = useCallback(() => {
    if (!abortControllerRef.current) {
      return;
    }
    abortReasonRef.current = "user";
    abortControllerRef.current.abort();
  }, []);

  const handleRetry = (regenerate: boolean) => {
    if (!sendIssue || isBusy) return;
    const prompt = sendIssue.prompt;
    setInput((current) => (current.trim() === prompt ? "" : current));
    void sendPrompt(prompt, regenerate ? undefined : sendIssue);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = safeInput.trim();
    if (!trimmed || isBusy) return;
    if (sendIssue?.prompt === trimmed && !sendIssue.confirmed) {
      handleRetry(false);
      return;
    }
    void sendPrompt(trimmed);
    setInput("");
  };

  const topSuggestions = useMemo(() => suggestions.slice(0, 8), [suggestions]);
  const formatRelativeTime = useRelativeTimeFormatter();

  return (
    <DashboardPage presentation="canvas" className={cn("gap-0 md:gap-6")}>
      <Card className="hidden border border-border/60 bg-muted/20 shadow-sm md:flex dark:bg-muted/10">
        <CardHeader>
          <PageHeader
            size="md"
            title={
              <>
                <span
                  aria-hidden="true"
                  className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"
                >
                  <SparklesIcon className="size-4" aria-hidden />
                </span>
                <span>{t.heroTitle}</span>
              </>
            }
            description={t.heroDescription}
            actions={
              <AssistantStats assistant={assistantStats} insights={insights} />
            }
            titleClassName="flex items-center gap-2 text-xl"
            descriptionClassName="text-muted-foreground"
          />
        </CardHeader>
      </Card>

      <div
        className={cn(
          DASHBOARD_SPLIT_PANE_CLASS_NAME,
          "min-h-0 flex-1 gap-0 lg:gap-6",
        )}
      >
        {/* Sidebar - Conversations */}
        <Card className="order-2 hidden min-h-0 flex-col border-slate-200 shadow-sm lg:order-1 lg:flex dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-slate-100 border-b pb-4 dark:border-slate-800">
            <div>
              <CardTitle className="font-semibold text-base">
                {t.sidebar.title}
              </CardTitle>
              <CardDescription className="text-xs">
                {t.sidebar.description}
              </CardDescription>
            </div>
            <Form method="post">
              <input type="hidden" name="_intent" value="create-session" />
              <Button
                type="submit"
                size="icon"
                className="size-9 rounded-lg bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                <PlusIcon className="size-4" aria-hidden />
                <span className="sr-only">{t.sidebar.newChatAria}</span>
              </Button>
            </Form>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3 pe-1">
            {threads.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-sky-100 dark:bg-sky-950/50">
                  <MessageSquareIcon className="size-5 text-sky-600 dark:text-sky-400" />
                </div>
                <p className="text-muted-foreground text-sm">
                  {t.sidebar.empty}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {threads.map((thread) => (
                  <ThreadLink
                    key={thread.id}
                    thread={thread}
                    isActive={thread.id === activeSessionId}
                    basePath={basePath}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Main Chat Area */}
        <section className="order-1 flex h-full min-h-0 flex-col border-border/60 bg-background lg:order-2 lg:h-auto lg:rounded-2xl lg:border lg:shadow-sm">
          {/* Chat Header */}
          <header className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-border/60 border-b bg-muted/10 px-3 py-2 sm:px-4 lg:px-6 lg:py-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <MessageSquareIcon className="size-5" aria-hidden />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  {activeThread ? activeThread.title : t.header.newConversation}
                </p>
                <p className="text-muted-foreground text-xs">
                  {activeThread?.lastActiveAt
                    ? t.header.updatedAgo.replace(
                        "{distance}",
                        formatRelativeTime(activeThread.lastActiveAt),
                      )
                    : t.header.readyFirstMessage}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Form method="post" className="lg:hidden">
                <input type="hidden" name="_intent" value="create-session" />
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon"
                  className="size-11"
                >
                  <PlusIcon className="size-4" aria-hidden />
                  <span className="sr-only">{t.sidebar.newChatAria}</span>
                </Button>
              </Form>
              <AssistantMobileSessions
                threads={threads}
                activeSessionId={activeSessionId}
                basePath={basePath}
                title={t.sidebar.title}
              />
              {activeThread ? (
                <span className="rounded-full border border-border/60 bg-muted/20 px-3 py-1.5 font-medium text-muted-foreground text-xs">
                  {t.header.messagesCount.replace(
                    "{count}",
                    String(activeThread.messageCount),
                  )}
                </span>
              ) : null}
            </div>
          </header>

          <div
            role="note"
            className="flex items-start gap-2 border-amber-200/80 border-b bg-amber-50/80 px-4 py-3 text-amber-950 text-sm dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-100"
          >
            <AlertTriangleIcon
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p className="leading-relaxed">{t.reliability.safetyNotice}</p>
          </div>

          {/* Messages Area */}
          <div className="flex flex-1 flex-col overflow-hidden bg-background">
            <Conversation>
              <ConversationContent className="gap-4 p-3 sm:p-4 lg:gap-6 lg:p-6">
                {messages.length === 0 ? (
                  <EmptyState />
                ) : (
                  <>
                    {messages.map((message) => (
                      <Message
                        key={message.id}
                        from={message.role}
                        data-response-state={message.responseState}
                      >
                        {/* Avatar */}
                        {message.role === "assistant" && (
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <SparklesIcon className="size-4" />
                          </div>
                        )}

                        <MessageContent
                          className={getAssistantMessageContentClassName(
                            message.role,
                          )}
                        >
                          {message.responseState === "incomplete" &&
                          sendIssue?.assistantMessageId !== message.id ? (
                            <p className="font-semibold text-amber-800 dark:text-amber-200">
                              {t.reliability.incompleteResponse}
                            </p>
                          ) : null}
                          {message.parts.map((part, index) => {
                            if (part.type === "text") {
                              const key = `${message.id}-part-${index}`;
                              return message.role === "assistant" ? (
                                <MessageResponse
                                  key={key}
                                  className="text-slate-700 dark:text-slate-200"
                                  isAnimating={
                                    streamingAssistantMessageId === message.id
                                  }
                                  aria-busy={
                                    message.responseState === "streaming"
                                  }
                                >
                                  {part.text}
                                </MessageResponse>
                              ) : (
                                <div
                                  key={key}
                                  className="whitespace-pre-wrap leading-relaxed"
                                >
                                  {part.text}
                                </div>
                              );
                            }
                            return null;
                          })}
                        </MessageContent>

                        {/* Avatar for user */}
                        {message.role === "user" && (
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/30 font-semibold text-foreground text-xs shadow-sm">
                            {userName?.charAt(0).toUpperCase() || "U"}
                          </div>
                        )}
                      </Message>
                    ))}

                    {sendIssue ? (
                      <div
                        role="alert"
                        data-response-state={sendIssue.kind}
                        className="ms-10 flex max-w-xl flex-col gap-3 rounded-xl border border-amber-300/70 bg-amber-50 p-4 text-amber-950 text-sm dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-100"
                      >
                        <p>
                          {sendIssue.kind === "incomplete"
                            ? t.reliability.incompleteResponse
                            : t.toasts.sendFailed}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="w-fit gap-2"
                          disabled={isBusy}
                          onClick={() => handleRetry(!!sendIssue.confirmed)}
                        >
                          <RefreshCwIcon
                            className="size-4"
                            aria-hidden="true"
                          />
                          {sendIssue.confirmed
                            ? regenerateLabel
                            : t.reliability.retry}
                        </Button>
                        {sendIssue.pending ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-fit"
                            disabled={isBusy}
                            onClick={() => handleRetry(true)}
                          >
                            {regenerateLabel}
                          </Button>
                        ) : null}
                      </div>
                    ) : null}

                    {/* Thinking indicator */}
                    {status === "submitted" && (
                      <Message
                        from="assistant"
                        role="status"
                        aria-live="polite"
                      >
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <SparklesIcon className="size-4" />
                        </div>
                        <MessageContent className="rounded-2xl bg-card px-5 py-3.5 shadow-sm ring-1 ring-border/60">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <div className="flex gap-1" aria-hidden="true">
                              <span className="size-2 animate-bounce rounded-full bg-sky-500 [animation-delay:-0.3s] motion-reduce:animate-none" />
                              <span className="size-2 animate-bounce rounded-full bg-sky-500 [animation-delay:-0.15s] motion-reduce:animate-none" />
                              <span className="size-2 animate-bounce rounded-full bg-sky-500 motion-reduce:animate-none" />
                            </div>
                            <span className="font-medium text-sm">
                              {thinkingLabel}
                            </span>
                          </div>
                        </MessageContent>
                      </Message>
                    )}
                  </>
                )}
              </ConversationContent>
              <ConversationScrollButton className="shadow-lg ring-1 ring-slate-200 dark:ring-slate-700" />
            </Conversation>
          </div>

          {/* Suggestions Bar */}
          {topSuggestions.length > 0 && messages.length === 0 ? (
            <div className="border-border/60 border-t bg-muted/10 px-3 py-3 sm:px-4 lg:px-6 lg:py-4">
              <p className="mb-3 flex items-center gap-2 font-semibold text-muted-foreground text-sm">
                <SparklesIcon className="size-3" />
                {quickPromptsLabel}
              </p>
              <Suggestions className="mt-3">
                {topSuggestions.map((suggestion) => (
                  <Suggestion
                    className="min-w-[11rem] max-w-[16rem] whitespace-normal rounded-xl border border-border/60 bg-background px-4 py-2.5 text-left text-foreground shadow-sm transition-colors hover:bg-muted/30"
                    disabled={isBusy}
                    key={suggestion.id}
                    onClick={() => handleSuggestion(suggestion.prompt)}
                    suggestion={suggestion.prompt}
                    title={suggestion.prompt}
                    variant="outline"
                  >
                    <span className="line-clamp-3 block font-medium text-sm">
                      {suggestion.prompt}
                    </span>
                  </Suggestion>
                ))}
              </Suggestions>
            </div>
          ) : null}

          {/* Input Area */}
          <div className="sticky bottom-0 z-10 shrink-0 border-border/60 border-t bg-background px-3 py-3 sm:px-4 lg:px-6 lg:pt-6 lg:pb-8">
            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-2 rounded-xl border border-border/60 bg-muted/20 p-2 shadow-sm focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-ring/20 lg:rounded-2xl lg:px-4 lg:py-4"
            >
              <textarea
                value={safeInput}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.input.placeholder}
                aria-label={t.reliability.inputLabel}
                disabled={isBusy}
                className="max-h-40 min-h-[3.25rem] w-full min-w-0 flex-1 resize-none border-0 bg-transparent px-0 py-0 text-base text-foreground leading-relaxed placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0 sm:pr-4"
                onKeyDown={(event) =>
                  handleAssistantComposerKeyDown(
                    event,
                    !!safeInput.trim() && !isBusy,
                  )
                }
              />
              {isBusy ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="min-h-11 min-w-11 shrink-0 rounded-xl border border-border bg-background px-3 text-foreground shadow-sm transition-colors hover:bg-muted lg:h-14 lg:min-w-14 lg:rounded-2xl lg:px-4"
                >
                  <span className="flex items-center justify-center gap-2 font-medium text-sm">
                    <SquareIcon className="size-4" aria-hidden="true" />
                    {t.reliability.stop}
                  </span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!safeInput.trim()}
                  className="size-11 shrink-0 rounded-xl bg-primary text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50 lg:size-14 lg:rounded-2xl"
                >
                  <span className="sr-only">{sendLabel}</span>
                  <svg
                    className="mx-auto size-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <title>{sendLabel}</title>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              )}
            </form>
          </div>
        </section>
      </div>
    </DashboardPage>
  );
}

function AssistantMobileSessions({
  threads,
  activeSessionId,
  basePath,
  title,
}: {
  threads: AssistantThreadSummary[];
  activeSessionId: string | null;
  basePath: string;
  title: string;
}) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="size-11 lg:hidden">
          <MenuIcon className="size-4" aria-hidden />
          <span className="sr-only">{title}</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[min(22rem,90vw)] p-0">
        <SheetHeader className="border-border border-b p-5">
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-2 overflow-y-auto p-4">
          {threads.map((thread) => (
            <ThreadLink
              key={thread.id}
              thread={thread}
              isActive={thread.id === activeSessionId}
              basePath={basePath}
            />
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function AssistantStats({
  assistant,
  insights,
}: {
  assistant: DashboardLayoutLoaderData["assistant"];
  insights: AssistantWorkspaceInsights;
}) {
  const translations = useTranslations();
  const { language } = useI18n();
  const t = translations.dashboard.assistant;
  const docStatusT = translations.dashboard.documents?.detail?.jobStatus;

  if (!t) {
    throw new Error("Assistant translations not found");
  }
  const isActive = assistant?.active ?? false;
  const metrics = [
    {
      label: t.stats.prompts,
      sublabel: t.stats.thisWeek,
      value: assistant?.promptsThisWeek ?? 0,
    },
    {
      label: t.stats.responses,
      sublabel: t.stats.thisWeek,
      value: assistant?.responsesThisWeek ?? 0,
    },
    {
      label: t.stats.flagged,
      sublabel: t.stats.biomarkers,
      value: insights.flaggedBiomarkers,
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div
          className={cn(
            "size-2 rounded-full shadow-sm",
            isActive
              ? "animate-pulse bg-green-500 motion-reduce:animate-none"
              : "bg-slate-400",
          )}
        />
        <span className="font-medium text-muted-foreground text-sm">
          {isActive ? t.stats.online : t.stats.idle}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-border/60 bg-background p-3 text-center shadow-sm"
          >
            <div className="mb-1 font-bold text-2xl text-foreground">
              {metric.value}
            </div>
            <div className="font-medium text-muted-foreground text-xs">
              {metric.label}
            </div>
            <div className="text-muted-foreground text-xs">
              {metric.sublabel}
            </div>
          </div>
        ))}
      </div>

      {(insights.latestDocument || insights.upcomingEvent) && (
        <div className="space-y-1.5 rounded-lg bg-muted/20 p-3">
          {insights.latestDocument && (
            <div className="flex items-start gap-2 text-xs">
              <div className="mt-0.5 size-1.5 shrink-0 rounded-full bg-sky-500" />
              <p className="text-muted-foreground">
                {t.stats.latestDoc}{" "}
                <span className="font-semibold text-foreground">
                  {insights.latestDocument.title ?? t.stats.untitled}
                </span>
                <span className="text-muted-foreground">
                  {" "}
                  (
                  {docStatusT?.[
                    insights.latestDocument.status as keyof typeof docStatusT
                  ] ?? insights.latestDocument.status}
                  )
                </span>
              </p>
            </div>
          )}
          {insights.upcomingEvent && (
            <div className="flex items-start gap-2 text-xs">
              <div className="mt-0.5 size-1.5 shrink-0 rounded-full bg-indigo-500" />
              <p className="text-slate-600 dark:text-slate-400">
                {t.stats.nextEvent}{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {insights.upcomingEvent.title}
                </span>
                <span className="text-muted-foreground">
                  {" "}
                  {t.stats.onDate}{" "}
                  {new Date(
                    insights.upcomingEvent.eventDate,
                  ).toLocaleDateString(getIntlLocaleTag(language))}
                </span>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ThreadLink({
  thread,
  isActive,
  basePath,
}: {
  thread: AssistantThreadSummary;
  isActive: boolean;
  basePath: string;
}) {
  const dashboardTranslations = useTranslations().dashboard;
  const t = dashboardTranslations.assistant;
  const archiveLabel = dashboardTranslations.messages.dropdown.archiveThread;
  const commonActions = useTranslations().common.actions;
  const formatRelativeTime = useRelativeTimeFormatter();

  if (!t) {
    throw new Error("Assistant translations not found");
  }
  return (
    <div className="relative">
      <NavLink
        to={getAssistantSessionPath(thread.id, { basePath })}
        prefetch="intent"
        className={({ isPending }) =>
          cn(
            "group relative flex flex-col gap-1.5 overflow-hidden rounded-xl border border-border/60 bg-background py-3 ps-4 pe-20 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            isActive ? "border-primary/40 bg-muted/20" : "hover:bg-muted/30",
            isPending ? "opacity-70" : "",
          )
        }
      >
        <div
          className={cn(
            "absolute start-0 top-0 h-full w-1",
            isActive ? "bg-primary" : "bg-transparent",
          )}
        />

        <div className="flex items-start justify-between gap-2">
          <span
            className={cn(
              "truncate font-medium text-sm leading-snug",
              isActive ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {thread.title}
          </span>
          {isActive && (
            <div className="size-2 shrink-0 rounded-full bg-primary shadow-sm" />
          )}
        </div>

        <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
          <MessageSquareIcon className="size-3" aria-hidden />
          <span>
            {t.header.messagesCount.replace(
              "{count}",
              String(thread.messageCount),
            )}
          </span>
          <span>·</span>
          <span>{formatRelativeTime(thread.lastActiveAt)}</span>
        </div>
      </NavLink>
      <Form method="post" className="absolute end-11 top-1.5 z-10">
        <input type="hidden" name="_intent" value="archive-session" />
        <input type="hidden" name="sessionId" value={thread.id} />
        <button
          type="submit"
          className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          aria-label={`${archiveLabel}: ${thread.title}`}
          title={archiveLabel}
        >
          <ArchiveIcon className="size-4" aria-hidden />
        </button>
      </Form>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button
            type="button"
            className="absolute end-1.5 top-1.5 z-10 inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            aria-label={`${commonActions.delete}: ${thread.title}`}
            title={commonActions.delete}
          >
            <Trash2Icon className="size-4" aria-hidden />
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{commonActions.delete}</AlertDialogTitle>
            <AlertDialogDescription>
              {commonActions.deleteConfirmation}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{commonActions.cancel}</AlertDialogCancel>
            <Form method="post">
              <input type="hidden" name="_intent" value="delete-session" />
              <input type="hidden" name="sessionId" value={thread.id} />
              <AlertDialogAction asChild>
                <Button type="submit" variant="destructive">
                  {commonActions.delete}
                </Button>
              </AlertDialogAction>
            </Form>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

async function buildAssistantInsights({
  patientId,
  snapshot,
  signals,
}: {
  patientId: string;
  snapshot: SnapshotRecord;
  signals: AssistantSnapshotSignals;
}): Promise<AssistantWorkspaceInsights> {
  const latestDocument = snapshot
    ? await resolveLatestDocument(patientId, snapshot)
    : null;
  const upcomingEventSignal = findNextTimelineEvent(signals.timelineEvents);
  const upcomingEvent = upcomingEventSignal
    ? {
        id: `timeline-${slugifyId(
          `${upcomingEventSignal.title}-${upcomingEventSignal.eventDate}`,
        )}`,
        title: upcomingEventSignal.title,
        eventDate: upcomingEventSignal.eventDate,
      }
    : null;

  return {
    flaggedBiomarkers: signals.flaggedBiomarkers.length,
    upcomingEvent,
    latestDocument,
  };
}

async function resolveLatestDocument(
  patientId: string,
  snapshot: Exclude<SnapshotRecord, null>,
) {
  const documentIds = parseDocumentIds(snapshot.documentIds);
  const [latestDocumentId] = documentIds;
  if (!latestDocumentId) {
    return null;
  }
  const document = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, latestDocumentId),
      eq(documents.patientId, patientId),
    ),
  });
  if (!document) {
    return null;
  }
  const uploadedAt = document.uploadedAt ?? document.createdAt ?? null;
  return {
    id: document.id,
    title: document.title,
    status: document.status,
    uploadedAt: toIsoString(uploadedAt),
  };
}

function parseDocumentIds(serialised: string | null): string[] {
  if (!serialised) {
    return [];
  }
  try {
    const parsed = JSON.parse(serialised) as unknown;
    if (Array.isArray(parsed)) {
      return parsed
        .map((value) => (typeof value === "string" ? value : null))
        .filter((value): value is string => Boolean(value));
    }
  } catch {
    return [];
  }
  return [];
}

function toIsoString(value: Date | string | number | null): string | null {
  if (!value) {
    return null;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "number") {
    return new Date(value).toISOString();
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
}

function EmptyState() {
  const t = useTranslations().dashboard.assistant;

  if (!t) {
    throw new Error("Assistant translations not found");
  }
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-12 text-center">
      <div className="flex size-20 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <SparklesIcon className="size-10" aria-hidden />
      </div>

      {/* Content */}
      <div className="max-w-md space-y-3">
        <h3 className="font-bold text-2xl text-foreground">{t.empty.title}</h3>
        <p className="text-balance text-muted-foreground leading-relaxed">
          {t.empty.description}
        </p>
      </div>

      {/* Feature Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {[
          t.empty.features.documentAnalysis,
          t.empty.features.visitPreparation,
          t.empty.features.healthSummaries,
          t.empty.features.biomarkerInsights,
        ].map((feature) => (
          <div
            key={feature}
            className="rounded-full border border-border/60 bg-muted/20 px-4 py-2 font-medium text-muted-foreground text-xs shadow-sm"
          >
            {feature}
          </div>
        ))}
      </div>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
