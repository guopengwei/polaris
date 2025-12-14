import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { and, eq } from "drizzle-orm";
import { MessageSquareIcon, PlusIcon, SparklesIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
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
  useRouteLoaderData,
} from "react-router";
import { toast } from "sonner";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "~/components/ai-elements/conversation";
import { Message, MessageContent } from "~/components/ai-elements/message";
import { MessageResponse } from "~/components/ai-elements/response";
import { Suggestion, Suggestions } from "~/components/ai-elements/suggestion";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { documents } from "~/lib/database/schema";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getDateFnsLocale } from "~/lib/i18n/date-fns";
import { dictionaries } from "~/lib/i18n/dictionaries";
import { resolveEffectiveAiLanguage } from "~/lib/i18n/effective-language.server";
import {
  type AssistantPromptSuggestion,
  type AssistantSnapshotSignals,
  type AssistantThreadSummary,
  type AssistantWorkspaceContext,
  archiveAssistantSession,
  createAssistantSessionRecord,
  ensureAssistantSession,
  extractAssistantSnapshotSignals,
  findNextTimelineEvent,
  generatePromptSuggestions,
  getAssistantThreadMessages,
  listAssistantThreads,
  slugifyId,
} from "~/lib/services/assistant-workspace.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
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
    uploadedAt: string;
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
  }>;
  suggestions: AssistantPromptSuggestion[];
  insights: AssistantWorkspaceInsights;
  userName: string;
  metaTitle: string;
};

type SnapshotRecord = Awaited<ReturnType<typeof ensureLatestSnapshot>>;

const ASSISTANT_ROUTE = "/dashboard/assistant" as const;

function useRelativeTimeFormatter() {
  const { language } = useI18n();

  const locale = useMemo(() => {
    return getDateFnsLocale(language);
  }, [language]);

  return useCallback(
    (isoString: string) => {
      if (!isoString) {
        return "";
      }
      try {
        return formatDistanceToNowStrict(parseISO(isoString), {
          addSuffix: true,
          locale,
        });
      } catch {
        return isoString;
      }
    },
    [locale],
  );
}

function getAssistantSessionPath(sessionId?: string | null) {
  if (!sessionId) return ASSISTANT_ROUTE;
  return `${ASSISTANT_ROUTE}?sessionId=${sessionId}`;
}

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: data?.metaTitle ?? "Assistant Workspace" },
];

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
  const { user } = await requireUser(request.headers);
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const url = new URL(request.url);
  const requestedSessionId = url.searchParams.get("sessionId");
  const language = await resolveEffectiveAiLanguage({ request, user });
  const t =
    dictionaries[language]?.dashboard.assistant ??
    dictionaries[DEFAULT_LANGUAGE].dashboard.assistant;
  const metaTitle = t.metaTitle ?? "Assistant Workspace";

  const ensuredSession = await ensureAssistantSession(user.id, {
    language,
  });
  const [threads, snapshot] = await Promise.all([
    listAssistantThreads(user.id),
    ensureLatestSnapshot(db, user.id),
  ]);

  const assistantContext: AssistantWorkspaceContext = {
    summary: snapshot?.summary ?? null,
  };

  const suggestions = generatePromptSuggestions(assistantContext, "patient");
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
    ? await getAssistantThreadMessages(user.id, activeSessionId, { limit: 200 })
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
  const { user } = await requireUser(request.headers);

  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const formData = await request.formData();
  const intent = String(formData.get("_intent") ?? "");
  const language = await resolveEffectiveAiLanguage({ request, user });
  const t =
    dictionaries[language]?.dashboard.assistant ??
    dictionaries[DEFAULT_LANGUAGE].dashboard.assistant;

  if (intent === "create-session") {
    const session = await createAssistantSessionRecord(user.id, {
      language,
    });
    return redirect(getAssistantSessionPath(session.id));
  }

  if (intent === "archive-session") {
    const sessionId = String(formData.get("sessionId") ?? "");
    if (!sessionId) {
      return data(
        {
          error: t?.actions?.missingSessionId ?? "Missing session id",
        },
        { status: 400 },
      );
    }
    await archiveAssistantSession(user.id, sessionId);
    return redirect(ASSISTANT_ROUTE);
  }

  return data(
    {
      error: t?.actions?.unsupportedAction ?? "Unsupported action",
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
  const {
    threads,
    activeSessionId,
    messages: initialMessages,
    suggestions,
    insights,
    userName,
  } = loaderData;

  const t = useTranslations().dashboard.assistant;

  if (!t) {
    throw new Error("Assistant translations not found");
  }
  const uiStrings = t.ui ?? null;
  const quickPromptsLabel = uiStrings?.quickPrompts ?? "Quick Prompts";
  const thinkingLabel = uiStrings?.thinking ?? "Thinking...";
  const sendLabel = uiStrings?.send ?? "Send message";
  const navigate = useNavigate();
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>("routes/dashboard/layout") ??
    null;

  const activeThread =
    threads.find((thread) => thread.id === activeSessionId) ?? null;

  // Convert initial messages to AI SDK format (filter out system messages)
  const convertedInitialMessages = useMemo(() => {
    return initialMessages
      .filter((msg) => msg.role !== "system")
      .map((msg) => ({
        id: msg.id,
        role: msg.role as "user" | "assistant",
        parts: [{ type: "text" as const, text: msg.content }],
      }));
  }, [initialMessages]);

  // Manage input state locally
  const [input, setInput] = useState("");

  // Create transport with API configuration
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: {
          sessionId: activeSessionId,
        },
      }),
    [activeSessionId],
  );

  // Use AI SDK's useChat hook
  const { messages, sendMessage, status, error } = useChat({
    id: activeSessionId ?? "assistant",
    messages: convertedInitialMessages,
    transport,
  });

  // Ensure input has a default value to prevent undefined errors
  const safeInput = input ?? "";

  useEffect(() => {
    if (!activeThread && threads.length > 0) {
      const fallbackId = threads[0]?.id;
      if (fallbackId) {
        navigate(getAssistantSessionPath(fallbackId), {
          replace: true,
        });
      }
    }
  }, [activeThread, navigate, threads]);

  useEffect(() => {
    if (error) {
      toast.error(t.toasts.sendFailed);
    }
  }, [error, t.toasts.sendFailed]);

  const assistantStats = layoutData?.assistant ?? null;
  const isStreaming = status === "streaming";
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

  const handleSuggestion = useCallback(
    (prompt: string) => {
      const trimmed = prompt.trim();
      if (!trimmed) {
        return;
      }

      if (!activeSessionId) {
        toast.error(t.toasts.selectConversation);
        return;
      }

      if (isStreaming) {
        toast.info(t.toasts.waitStreaming);
        return;
      }

      // Use AI SDK's sendMessage function
      sendMessage({ text: trimmed });
    },
    [
      activeSessionId,
      isStreaming,
      sendMessage,
      t.toasts.selectConversation,
      t.toasts.waitStreaming,
    ],
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = safeInput.trim();
      if (!trimmed || isStreaming) {
        return;
      }

      if (!activeSessionId) {
        toast.error(t.toasts.selectConversation);
        return;
      }

      sendMessage({ text: trimmed });
      setInput("");
    },
    [
      safeInput,
      isStreaming,
      activeSessionId,
      sendMessage,
      t.toasts.selectConversation,
    ],
  );

  const topSuggestions = useMemo(() => suggestions.slice(0, 8), [suggestions]);
  const formatRelativeTime = useRelativeTimeFormatter();

  return (
    <div className="flex flex-col gap-6">
      {/* Hero Header with Gradient */}
      <Card className="relative overflow-hidden border-sky-200/60 bg-gradient-to-br from-sky-50 via-white to-indigo-50 dark:border-sky-500/30 dark:from-sky-950/40 dark:via-slate-900 dark:to-indigo-950/40">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.1),transparent_50%)]" />
        <CardHeader className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-2 text-xl">
              <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-500 shadow-lg">
                <SparklesIcon className="size-4 text-white" aria-hidden />
              </div>
              <span className="bg-gradient-to-r from-sky-600 to-indigo-600 bg-clip-text text-transparent dark:from-sky-400 dark:to-indigo-400">
                {t.heroTitle}
              </span>
            </CardTitle>
            <CardDescription className="text-slate-600 dark:text-slate-400">
              {t.heroDescription}
            </CardDescription>
          </div>
          <AssistantStats assistant={assistantStats} insights={insights} />
        </CardHeader>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]">
        {/* Sidebar - Conversations */}
        <Card className="order-2 self-start border-slate-200 shadow-sm lg:sticky lg:top-24 lg:order-1 dark:border-slate-800">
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
                className="size-9 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md transition-all hover:scale-105 hover:shadow-lg"
              >
                <PlusIcon className="size-4" aria-hidden />
                <span className="sr-only">{t.sidebar.newChatAria}</span>
              </Button>
            </Form>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 p-3 lg:max-h-[calc(100vh-20rem)] lg:overflow-y-auto lg:pr-1">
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
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Main Chat Area */}
        <section className="order-1 flex min-h-[55vh] flex-col rounded-2xl border border-slate-200 bg-white shadow-lg lg:order-2 lg:h-[calc(100vh-12rem)] dark:border-slate-800 dark:bg-slate-900">
          {/* Chat Header */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-slate-100 border-b bg-gradient-to-r from-slate-50 to-white px-6 py-4 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900/50">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 shadow-md">
                <MessageSquareIcon className="size-5 text-white" aria-hidden />
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">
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
            {activeThread ? (
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-gradient-to-r from-sky-100 to-indigo-100 px-3 py-1.5 font-medium text-sky-700 text-xs shadow-sm dark:from-sky-950 dark:to-indigo-950 dark:text-sky-300">
                  {t.header.messagesCount.replace(
                    "{count}",
                    String(activeThread.messageCount),
                  )}
                </span>
              </div>
            ) : null}
          </header>

          {/* Messages Area */}
          <div className="flex flex-1 flex-col overflow-hidden bg-gradient-to-b from-slate-50/50 to-white dark:from-slate-900/50 dark:to-slate-900">
            <Conversation>
              <ConversationContent className="gap-6 p-6">
                {messages.length === 0 ? (
                  <EmptyState />
                ) : (
                  <>
                    {messages.map((message) => (
                      <Message key={message.id} from={message.role}>
                        {/* Avatar */}
                        {message.role === "assistant" && (
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 shadow-md">
                            <SparklesIcon className="size-4 text-white" />
                          </div>
                        )}

                        <MessageContent
                          className={cn(
                            message.role === "user"
                              ? "group-[.is-user]:!text-white rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 px-5 py-3.5 text-white shadow-lg"
                              : "rounded-2xl bg-white px-5 py-3.5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700",
                          )}
                        >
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
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 font-semibold text-white text-xs shadow-md">
                            {userName?.charAt(0).toUpperCase() || "U"}
                          </div>
                        )}
                      </Message>
                    ))}

                    {/* Thinking indicator */}
                    {status === "submitted" && (
                      <Message from="assistant">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 shadow-md">
                          <SparklesIcon className="size-4 text-white" />
                        </div>
                        <MessageContent className="rounded-2xl bg-white px-5 py-3.5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
                          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                            <div className="flex gap-1">
                              <span className="size-2 animate-bounce rounded-full bg-sky-500 [animation-delay:-0.3s]" />
                              <span className="size-2 animate-bounce rounded-full bg-sky-500 [animation-delay:-0.15s]" />
                              <span className="size-2 animate-bounce rounded-full bg-sky-500" />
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
            <div className="border-slate-100 border-t bg-gradient-to-r from-slate-50 to-white px-6 py-4 dark:border-slate-800 dark:from-slate-900 dark:to-slate-900/50">
              <p className="mb-3 flex items-center gap-2 font-semibold text-[0.65rem] text-muted-foreground uppercase tracking-[0.2em]">
                <SparklesIcon className="size-3" />
                {quickPromptsLabel}
              </p>
              <Suggestions className="mt-3">
                {topSuggestions.map((suggestion) => (
                  <Suggestion
                    className="min-w-[11rem] max-w-[16rem] truncate rounded-xl border-slate-200 bg-white px-4 py-2.5 text-left text-slate-700 shadow-sm transition-all hover:scale-105 hover:border-sky-300 hover:bg-gradient-to-r hover:from-sky-50 hover:to-indigo-50 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-600"
                    disabled={isStreaming}
                    key={suggestion.id}
                    onClick={() => handleSuggestion(suggestion.prompt)}
                    suggestion={suggestion.prompt}
                    title={suggestion.prompt}
                    variant="outline"
                  >
                    <span className="block truncate font-medium text-sm">
                      {suggestion.prompt}
                    </span>
                  </Suggestion>
                ))}
              </Suggestions>
            </div>
          ) : null}

          {/* Input Area */}
          <div className="border-slate-100 border-t bg-white px-6 pt-6 pb-8 dark:border-slate-800 dark:bg-slate-900">
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-4 shadow-sm focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100 sm:flex-row sm:items-end dark:border-slate-700 dark:bg-slate-900/60 dark:focus-within:border-sky-700 dark:focus-within:ring-slate-800"
            >
              <textarea
                value={safeInput}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.input.placeholder}
                disabled={isStreaming}
                className="max-h-40 min-h-[3.25rem] w-full min-w-0 flex-1 resize-none border-0 bg-transparent px-0 py-0 text-base text-slate-900 leading-relaxed placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-0 sm:pr-4 dark:text-white dark:placeholder:text-slate-400"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (safeInput.trim() && !isStreaming) {
                      e.currentTarget.form?.requestSubmit();
                    }
                  }
                }}
              />
              <button
                type="submit"
                disabled={!safeInput.trim() || isStreaming}
                className="h-14 w-14 shrink-0 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md transition-all hover:scale-105 hover:shadow-lg disabled:opacity-50 disabled:hover:scale-100"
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
            </form>
          </div>
        </section>
      </div>
    </div>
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
      color: "from-sky-400 to-blue-500",
    },
    {
      label: t.stats.responses,
      sublabel: t.stats.thisWeek,
      value: assistant?.responsesThisWeek ?? 0,
      color: "from-indigo-400 to-purple-500",
    },
    {
      label: t.stats.flagged,
      sublabel: t.stats.biomarkers,
      value: insights.flaggedBiomarkers,
      color: "from-amber-400 to-orange-500",
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div
          className={cn(
            "size-2 rounded-full shadow-sm",
            isActive ? "animate-pulse bg-green-500" : "bg-slate-400",
          )}
        />
        <span className="font-semibold text-slate-700 text-xs uppercase tracking-wide dark:text-slate-300">
          {isActive ? t.stats.online : t.stats.idle}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="group relative overflow-hidden rounded-xl bg-white p-3 text-center shadow-sm ring-1 ring-slate-200 transition-all hover:shadow-md dark:bg-slate-800 dark:ring-slate-700"
          >
            <div
              className={cn(
                "absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity group-hover:opacity-10",
                metric.color,
              )}
            />
            <div className="relative">
              <div className="mb-1 font-bold text-2xl text-slate-900 dark:text-white">
                {metric.value}
              </div>
              <div className="font-medium text-[0.65rem] text-muted-foreground uppercase tracking-wider">
                {metric.label}
              </div>
              <div className="text-[0.6rem] text-muted-foreground">
                {metric.sublabel}
              </div>
            </div>
          </div>
        ))}
      </div>

      {(insights.latestDocument || insights.upcomingEvent) && (
        <div className="space-y-1.5 rounded-lg bg-white/50 p-3 backdrop-blur-sm dark:bg-slate-800/50">
          {insights.latestDocument && (
            <div className="flex items-start gap-2 text-xs">
              <div className="mt-0.5 size-1.5 shrink-0 rounded-full bg-sky-500" />
              <p className="text-slate-600 dark:text-slate-400">
                {t.stats.latestDoc}{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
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
                  ).toLocaleDateString()}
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
}: {
  thread: AssistantThreadSummary;
  isActive: boolean;
}) {
  const t = useTranslations().dashboard.assistant;
  const formatRelativeTime = useRelativeTimeFormatter();

  if (!t) {
    throw new Error("Assistant translations not found");
  }
  return (
    <NavLink
      to={getAssistantSessionPath(thread.id)}
      prefetch="intent"
      className={({ isPending }) =>
        cn(
          "group relative flex flex-col gap-1.5 overflow-hidden rounded-xl border px-4 py-3 transition-all duration-200",
          isActive
            ? "border-sky-400 bg-gradient-to-r from-sky-50 to-indigo-50 shadow-md ring-1 ring-sky-200 dark:from-sky-950/50 dark:to-indigo-950/50 dark:ring-sky-800"
            : "border-slate-200 bg-white hover:border-sky-300 hover:bg-gradient-to-r hover:from-slate-50 hover:to-sky-50 hover:shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:hover:border-sky-700",
          isPending ? "opacity-70" : "",
        )
      }
    >
      <div
        className={cn(
          "absolute top-0 left-0 h-full w-1 transition-all",
          isActive
            ? "bg-gradient-to-b from-sky-500 to-indigo-600"
            : "bg-transparent",
        )}
      />

      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "truncate font-medium text-sm leading-snug",
            isActive
              ? "text-slate-900 dark:text-white"
              : "text-slate-700 group-hover:text-slate-900 dark:text-slate-200 dark:group-hover:text-white",
          )}
        >
          {thread.title}
        </span>
        {isActive && (
          <div className="size-2 shrink-0 rounded-full bg-sky-500 shadow-sm" />
        )}
      </div>

      <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <MessageSquareIcon className="size-3" />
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
  const uploadedAt =
    document.uploadedAt ?? document.createdAt ?? new Date().toISOString();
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

function toIsoString(value: Date | string | number | null): string {
  if (!value) {
    return new Date().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "number") {
    return new Date(value).toISOString();
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed)
    ? new Date().toISOString()
    : new Date(parsed).toISOString();
}

function EmptyState() {
  const t = useTranslations().dashboard.assistant;

  if (!t) {
    throw new Error("Assistant translations not found");
  }
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-12 text-center">
      {/* Animated Icon */}
      <div className="relative">
        <div className="absolute inset-0 animate-ping rounded-full bg-sky-400 opacity-20" />
        <div className="relative flex size-20 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-600 shadow-2xl">
          <SparklesIcon
            className="size-10 animate-pulse text-white"
            aria-hidden
          />
        </div>
      </div>

      {/* Content */}
      <div className="max-w-md space-y-3">
        <h3 className="bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text font-bold text-2xl text-transparent dark:from-white dark:to-slate-300">
          {t.empty.title}
        </h3>
        <p className="text-balance text-slate-600 leading-relaxed dark:text-slate-400">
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
            className="rounded-full border border-sky-200 bg-gradient-to-r from-sky-50 to-indigo-50 px-4 py-2 font-medium text-sky-700 text-xs shadow-sm dark:border-sky-800 dark:from-sky-950/50 dark:to-indigo-950/50 dark:text-sky-300"
          >
            {feature}
          </div>
        ))}
      </div>
    </div>
  );
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
