import { formatDistanceToNowStrict, parseISO } from "date-fns";
import {
  MessageSquareIcon,
  PlusIcon,
  SparklesIcon,
  UserRoundIcon,
} from "lucide-react";
import type { ReactElement, ReactNode } from "react";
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
import { toast } from "sonner";

import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { estimateTokenUsage } from "~/lib/assistant/token-estimator";
import { isPatientRole } from "~/lib/constants/roles";
import {
  type AssistantChatMessage,
  type AssistantPromptSuggestion,
  type AssistantThreadSummary,
  archiveAssistantSession,
  createAssistantMessage,
  createAssistantSessionRecord,
  ensureAssistantSession,
  fetchAssistantContext,
  generatePromptSuggestions,
  getAssistantSession,
  getAssistantThreadMessages,
  listAssistantThreads,
  synthesizeAssistantReply,
  touchAssistantSession,
  updateUsageCounters,
} from "~/lib/services/assistant-workspace.server";
import { cn } from "~/lib/utils";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";

export const middleware = [requireAuth];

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
  messages: AssistantChatMessage[];
  suggestions: AssistantPromptSuggestion[];
  insights: AssistantWorkspaceInsights;
};

const ASSISTANT_ROUTE = "/dashboard/assistant" as const;

function getAssistantSessionPath(sessionId?: string | null) {
  if (!sessionId) return ASSISTANT_ROUTE;
  return `${ASSISTANT_ROUTE}?sessionId=${sessionId}`;
}

export const meta: MetaFunction = () => [{ title: "Assistant Workspace" }];

export const handle = {
  breadcrumb: () => ({
    label: "Assistant",
    to: ASSISTANT_ROUTE,
  }),
};

export async function loader({ request }: LoaderFunctionArgs) {
  const { user } = requireUser();
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const url = new URL(request.url);
  const requestedSessionId = url.searchParams.get("sessionId");

  const ensuredSession = await ensureAssistantSession(user.id);
  const [threads, context] = await Promise.all([
    listAssistantThreads(user.id),
    fetchAssistantContext(user.id),
  ]);

  const suggestions = generatePromptSuggestions(context, "patient");

  const firstDocument = context.documents.at(0) ?? null;

  const insights: AssistantWorkspaceInsights = {
    flaggedBiomarkers: context.biomarkers.filter((b) => b.isFlagged).length,
    upcomingEvent:
      context.timeline
        .slice()
        .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
        .find((event) => new Date(event.eventDate) >= new Date()) ?? null,
    latestDocument: firstDocument
      ? {
          id: firstDocument.id,
          title: firstDocument.title,
          status: firstDocument.status,
          uploadedAt: firstDocument.uploadedAt,
        }
      : null,
  };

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
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const { user } = requireUser();
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const formData = await request.formData();
  const intent = String(formData.get("_intent") ?? "");

  if (intent === "create-session") {
    const session = await createAssistantSessionRecord(user.id);
    return redirect(getAssistantSessionPath(session.id));
  }

  if (intent === "archive-session") {
    const sessionId = String(formData.get("sessionId") ?? "");
    if (!sessionId) {
      return data({ error: "Missing session id" }, { status: 400 });
    }
    await archiveAssistantSession(user.id, sessionId);
    return redirect(ASSISTANT_ROUTE);
  }

  if (intent === "send-message") {
    const sessionId = String(formData.get("sessionId") ?? "");
    const prompt = String(formData.get("message") ?? "").trim();

    if (!sessionId) {
      return data({ error: "Missing session id" }, { status: 400 });
    }

    if (prompt.length === 0) {
      return data({ error: "Message cannot be empty" }, { status: 400 });
    }

    const session = await getAssistantSession(user.id, sessionId);
    if (!session || session.status === "archived") {
      return data({ error: "Session is no longer available" }, { status: 404 });
    }

    const now = new Date();
    const userMessageId = crypto.randomUUID();

    await createAssistantMessage({
      id: userMessageId,
      sessionId,
      patientId: user.id,
      role: "user",
      content: prompt,
      metadata: JSON.stringify({ source: "workspace" }),
      createdAt: now,
    });

    const context = await fetchAssistantContext(user.id);
    const assistantReply = await synthesizeAssistantReply(
      user.id,
      prompt,
      context,
    );

    const assistantMessageId = crypto.randomUUID();
    await createAssistantMessage({
      id: assistantMessageId,
      sessionId,
      patientId: user.id,
      role: "assistant",
      content: assistantReply.content,
      metadata: JSON.stringify({
        source: "workspace",
        ...assistantReply.metadata,
      }),
      tokenCount: assistantReply.tokenEstimate,
      createdAt: new Date(),
    });

    await touchAssistantSession(user.id, sessionId);
    await updateUsageCounters(user.id, {
      prompts: 1,
      responses: 1,
      tokensPrompt: estimateTokenUsage(prompt),
      tokensCompletion:
        assistantReply.tokenEstimate ??
        estimateTokenUsage(assistantReply.content),
    });

    if (request.headers.get("accept")?.includes("text/event-stream")) {
      return streamAssistantResponse({
        content: assistantReply.content,
        messageId: assistantMessageId,
      });
    }

    return data(
      {
        assistantMessageId,
        content: assistantReply.content,
      },
      { status: 200 },
    );
  }

  return data({ error: "Unsupported action" }, { status: 400 });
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
  } = loaderData;
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(
    null,
  );

  const revalidator = useRevalidator();
  const navigate = useNavigate();
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>("routes/dashboard/layout") ??
    null;

  const activeThread =
    threads.find((thread) => thread.id === activeSessionId) ?? null;

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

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

  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length === 0) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const assistantStats = layoutData?.assistant ?? null;

  const handleSuggestion = useCallback((prompt: string) => {
    setDraft((current) => (current ? `${current} ${prompt}` : prompt));
  }, []);

  const handleSendMessage = useCallback(async () => {
    if (!activeSessionId) {
      toast.error("Select a conversation before sending a message.");
      return;
    }
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }

    const optimisticId = crypto.randomUUID();
    const timestamp = new Date().toISOString();

    setMessages((prev) => [
      ...prev,
      {
        id: optimisticId,
        role: "user",
        content: trimmed,
        createdAt: timestamp,
        tokenEstimate: estimateTokenUsage(trimmed),
      },
    ]);
    setDraft("");
    setIsStreaming(true);

    try {
      const response = await streamAssistantFromServer({
        sessionId: activeSessionId,
        message: trimmed,
        onChunk(chunk, messageId) {
          setStreamingMessageId(messageId);
          setMessages((prev) => {
            const existing = prev.find((msg) => msg.id === messageId);
            if (existing) {
              return prev.map((msg) =>
                msg.id === messageId
                  ? {
                      ...msg,
                      content: msg.content + chunk,
                    }
                  : msg,
              );
            }
            return [
              ...prev,
              {
                id: messageId,
                role: "assistant",
                content: chunk,
                createdAt: new Date().toISOString(),
                tokenEstimate: null,
              },
            ];
          });
        },
        onComplete(payload) {
          if (!payload) return;
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === payload.messageId
                ? { ...msg, content: payload.content }
                : msg,
            ),
          );
        },
      });

      if (!response.ok && response.error) {
        toast.error(response.error);
      }
    } catch (error) {
      console.error("Assistant workspace streaming error", error);
      toast.error("We couldn't reach the assistant. Please try again.");
    } finally {
      setIsStreaming(false);
      setStreamingMessageId(null);
      revalidator.revalidate();
    }
  }, [activeSessionId, draft, revalidator]);

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-sky-200/60 bg-sky-50 dark:border-sky-500/30 dark:bg-sky-950/20">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-2 text-xl">
              <SparklesIcon className="size-5 text-sky-500" aria-hidden />
              Assistant workspace
            </CardTitle>
            <CardDescription>
              Continue conversations, tap quick prompts, and stream real-time
              markdown responses.
            </CardDescription>
          </div>
          <AssistantStats assistant={assistantStats} insights={insights} />
        </CardHeader>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[20rem,1fr]">
        <aside className="flex flex-col gap-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Conversations</CardTitle>
              <Form method="post">
                <input type="hidden" name="_intent" value="create-session" />
                <Button type="submit" size="sm" variant="outline">
                  <PlusIcon className="mr-2 size-4" aria-hidden />
                  New chat
                </Button>
              </Form>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {threads.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No conversations yet. Start a new chat to begin.
                </p>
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

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quick prompts</CardTitle>
              <CardDescription>
                Drop one into the composer to jump-start the assistant.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <PromptSuggestionList
                suggestions={suggestions}
                onSuggestion={handleSuggestion}
              />
            </CardContent>
          </Card>
        </aside>

        <section className="flex min-h-[28rem] flex-col rounded-xl border border-border/70 bg-background shadow-sm">
          <header className="flex items-center gap-3 border-border/60 border-b px-5 py-4">
            <MessageSquareIcon className="size-5 text-sky-500" aria-hidden />
            <div>
              <p className="font-semibold">
                {activeThread ? activeThread.title : "Conversation"}
              </p>
              <p className="text-muted-foreground text-xs">
                {activeThread?.lastActiveAt
                  ? `Updated ${formatDistanceToNowStrict(
                      parseISO(activeThread.lastActiveAt),
                      {
                        addSuffix: true,
                      },
                    )}`
                  : "Waiting for first message"}
              </p>
            </div>
          </header>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
            {messages.length === 0 ? (
              <EmptyState />
            ) : (
              messages.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isStreaming={streamingMessageId === message.id && isStreaming}
                />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <footer className="border-border/60 border-t bg-muted/40 px-5 py-4">
            <Composer
              value={draft}
              onChange={setDraft}
              onSend={handleSendMessage}
              isStreaming={isStreaming}
            />
          </footer>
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
  const status = assistant?.active ? "Assistant online" : "Assistant idle";
  const metrics = [
    {
      label: "Prompts this week",
      value: assistant?.promptsThisWeek ?? 0,
    },
    {
      label: "Responses this week",
      value: assistant?.responsesThisWeek ?? 0,
    },
    {
      label: "Flagged biomarkers",
      value: insights.flaggedBiomarkers,
    },
  ];

  return (
    <div className="flex flex-col gap-2 text-slate-700 text-sm dark:text-slate-200">
      <span className="font-semibold text-sky-600 text-xs uppercase tracking-wide dark:text-sky-300">
        {status}
      </span>
      <div className="grid grid-cols-3 gap-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-lg bg-white/60 px-3 py-2 text-center shadow-sm dark:bg-slate-900/40"
          >
            <span className="font-semibold text-base">{metric.value}</span>
            <p className="text-muted-foreground text-xs">{metric.label}</p>
          </div>
        ))}
      </div>
      {insights.latestDocument ? (
        <p className="text-muted-foreground text-xs">
          Latest doc:{" "}
          <strong>{insights.latestDocument.title ?? "Untitled"}</strong> (
          {insights.latestDocument.status})
        </p>
      ) : null}
      {insights.upcomingEvent ? (
        <p className="text-muted-foreground text-xs">
          Next timeline event: <strong>{insights.upcomingEvent.title}</strong>{" "}
          on {new Date(insights.upcomingEvent.eventDate).toLocaleDateString()}
        </p>
      ) : null}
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
  return (
    <NavLink
      to={getAssistantSessionPath(thread.id)}
      prefetch="intent"
      className={({ isPending }) =>
        cn(
          "flex flex-col gap-1 rounded-lg border px-3 py-2 transition hover:border-sky-300 hover:bg-sky-50",
          isActive
            ? "border-sky-400 bg-sky-50 font-medium shadow-sm"
            : "border-border/60 bg-background",
          isPending ? "opacity-70" : "",
        )
      }
    >
      <span className="text-sm">{thread.title}</span>
      <span className="text-muted-foreground text-xs">
        {thread.messageCount} messages · Updated{" "}
        {formatRelative(thread.lastActiveAt)}
      </span>
    </NavLink>
  );
}

function PromptSuggestionList({
  suggestions,
  onSuggestion,
}: {
  suggestions: AssistantPromptSuggestion[];
  onSuggestion(prompt: string): void;
}) {
  const grouped = useMemo(() => {
    return suggestions.reduce<Record<string, AssistantPromptSuggestion[]>>(
      (acc, suggestion) => {
        const bucket = acc[suggestion.category] ?? [];
        bucket.push(suggestion);
        acc[suggestion.category] = bucket;
        return acc;
      },
      {},
    );
  }, [suggestions]);

  if (suggestions.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Prompts will appear here as we learn more about your care plan.
      </p>
    );
  }

  return (
    <>
      {Object.entries(grouped).map(([category, items]) => (
        <div key={category} className="flex flex-col gap-2">
          <p className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
            {category}
          </p>
          <div className="flex flex-wrap gap-2">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSuggestion(item.prompt)}
                className="rounded-full border border-sky-200/70 bg-sky-50 px-3 py-2 text-left font-medium text-sky-800 text-xs shadow-sm transition hover:border-sky-300 hover:bg-sky-100 dark:border-sky-500/40 dark:bg-sky-900/30 dark:text-sky-100"
              >
                {item.title}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function MessageBubble({
  message,
  isStreaming,
}: {
  message: AssistantChatMessage;
  isStreaming: boolean;
}) {
  const isAssistant = message.role === "assistant";
  const avatar = isAssistant ? (
    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-500/10 text-sky-600 dark:bg-sky-900/30 dark:text-sky-200">
      <SparklesIcon className="size-4" aria-hidden />
    </div>
  ) : (
    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700 dark:bg-slate-700/70 dark:text-slate-100">
      <UserRoundIcon className="size-4" aria-hidden />
    </div>
  );

  return (
    <div
      className={cn(
        "flex gap-4 rounded-xl border px-4 py-3 shadow-sm",
        isAssistant
          ? "border-sky-200/70 bg-white dark:border-sky-500/40 dark:bg-slate-900/40"
          : "border-border/60 bg-muted/50 dark:bg-slate-900/60",
      )}
    >
      {avatar}
      <div className="flex flex-1 flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-sm">
            {isAssistant ? "Assistant" : "You"}
          </span>
          <span className="text-muted-foreground text-xs">
            {formatRelative(message.createdAt)}
          </span>
        </div>
        <div className="prose prose-sm dark:prose-invert max-w-none">
          {isAssistant ? (
            <StreamingMarkdown content={message.content} />
          ) : (
            <p className="whitespace-pre-wrap leading-relaxed">
              {message.content}
            </p>
          )}
        </div>
        {isStreaming && isAssistant ? (
          <span className="text-sky-500 text-xs">Streaming response…</span>
        ) : null}
      </div>
    </div>
  );
}

function StreamingMarkdown({ content }: { content: string }) {
  const blocks = useMemo(() => parseMarkdown(content), [content]);
  return (
    <div className="flex flex-col gap-3 text-sm leading-relaxed">{blocks}</div>
  );
}

function Composer({
  value,
  onChange,
  onSend,
  isStreaming,
}: {
  value: string;
  onChange(value: string): void;
  onSend(): void;
  isStreaming: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        placeholder="Ask the assistant for summaries, next steps, or follow-ups…"
        className="w-full resize-none rounded-lg border border-border/60 bg-background px-3 py-2 text-sm shadow-sm focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-200 disabled:opacity-70"
        disabled={isStreaming}
      />
      <div className="flex items-center justify-end gap-2 text-muted-foreground text-xs">
        <span>{value.trim().length} characters</span>
        <Button
          type="button"
          onClick={onSend}
          disabled={isStreaming || value.trim().length === 0}
        >
          {isStreaming ? "Assistant typing…" : "Send"}
        </Button>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center text-muted-foreground text-sm">
      <SparklesIcon className="size-10 text-sky-400" aria-hidden />
      <div className="space-y-2">
        <p className="font-semibold text-base text-slate-800 dark:text-slate-100">
          Start a conversation
        </p>
        <p>
          Ask about documents, prep for upcoming visits, or request support
          team-ready summaries.
        </p>
      </div>
    </div>
  );
}

function formatRelative(date: string) {
  try {
    return formatDistanceToNowStrict(parseISO(date), { addSuffix: true });
  } catch {
    return date;
  }
}

function parseMarkdown(content: string): ReactElement[] {
  const lines = content.split("\n");
  const nodes: ReactElement[] = [];
  const blockKeyCounts = new Map<string, number>();
  let listBuffer: string[] = [];

  const nextKey = (prefix: string) => {
    const count = blockKeyCounts.get(prefix) ?? 0;
    blockKeyCounts.set(prefix, count + 1);
    return `${prefix}-${count}`;
  };

  const slugify = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32);

  function flushList() {
    if (listBuffer.length === 0) return;
    const listKey = nextKey("list");
    const itemCounts = new Map<string, number>();

    nodes.push(
      <ul key={listKey} className="list-disc space-y-1 pl-5">
        {listBuffer.map((item) => {
          const base = slugify(item) || "item";
          const count = itemCounts.get(base) ?? 0;
          itemCounts.set(base, count + 1);
          const itemKey = `${listKey}-${base}-${count}`;
          return <li key={itemKey}>{renderInlineMarkdown(item)}</li>;
        })}
      </ul>,
    );
    listBuffer = [];
  }

  for (const rawLine of lines) {
    const trimmed = rawLine.trimEnd();
    if (trimmed.startsWith("- ")) {
      listBuffer.push(trimmed.slice(2));
      continue;
    }

    flushList();

    if (trimmed.length === 0) {
      nodes.push(<span key={nextKey("spacer")} className="block h-2" />);
      continue;
    }

    if (trimmed === "---") {
      nodes.push(<hr key={nextKey("divider")} className="border-border/60" />);
      continue;
    }

    if (trimmed.startsWith("## ")) {
      nodes.push(
        <h3 key={nextKey("heading")} className="font-semibold text-base">
          {renderInlineMarkdown(trimmed.slice(3))}
        </h3>,
      );
      continue;
    }

    if (trimmed.startsWith("# ")) {
      nodes.push(
        <h2 key={nextKey("heading")} className="font-semibold text-lg">
          {renderInlineMarkdown(trimmed.slice(2))}
        </h2>,
      );
      continue;
    }

    nodes.push(
      <p key={nextKey("paragraph")} className="whitespace-pre-wrap">
        {renderInlineMarkdown(trimmed)}
      </p>,
    );
  }

  flushList();
  return nodes;
}

function renderInlineMarkdown(text: string): ReactNode {
  const elements: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/g;
  let lastIndex = 0;
  let keyIndex = 0;
  let match: RegExpExecArray | null = pattern.exec(text);

  while (match) {
    if (match.index > lastIndex) {
      elements.push(text.slice(lastIndex, match.index));
    }

    const token = match[0] ?? "";
    if (token.startsWith("**")) {
      elements.push(
        <strong key={`strong-${keyIndex++}`}>{token.slice(2, -2)}</strong>,
      );
    } else if (token.startsWith("_")) {
      elements.push(<em key={`em-${keyIndex++}`}>{token.slice(1, -1)}</em>);
    } else if (token.startsWith("`")) {
      elements.push(
        <code
          key={`code-${keyIndex++}`}
          className="rounded bg-muted px-1 py-0.5"
        >
          {token.slice(1, -1)}
        </code>,
      );
    }

    lastIndex = match.index + token.length;
    match = pattern.exec(text);
  }

  if (lastIndex < text.length) {
    elements.push(text.slice(lastIndex));
  }

  return <>{elements}</>;
}

async function streamAssistantFromServer({
  sessionId,
  message,
  onChunk,
  onComplete,
}: {
  sessionId: string;
  message: string;
  onChunk(chunk: string, messageId: string): void;
  onComplete(payload: { messageId: string; content: string } | null): void;
}) {
  const formData = new FormData();
  formData.append("_intent", "send-message");
  formData.append("sessionId", sessionId);
  formData.append("message", message);

  const response = await fetch(ASSISTANT_ROUTE, {
    method: "POST",
    body: formData,
    headers: {
      Accept: "text/event-stream",
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    return { ok: false, error: errorText };
  }

  const assistantId =
    response.headers.get("X-Assistant-Message-Id") ?? crypto.randomUUID();

  if (!response.body) {
    return { ok: false, error: "No response body" };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let donePayload: { messageId: string; content: string } | null = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const rawEvent = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      const parsed = parseSseEvent(rawEvent);
      if (parsed?.event === "chunk") {
        try {
          const payload = JSON.parse(parsed.data) as { chunk: string };
          if (payload.chunk) {
            onChunk(payload.chunk, assistantId);
          }
        } catch {
          // ignore parsing errors
        }
      } else if (parsed?.event === "done") {
        try {
          const payload = JSON.parse(parsed.data) as {
            messageId: string;
            content: string;
          };
          donePayload = {
            messageId: payload.messageId ?? assistantId,
            content: payload.content,
          };
        } catch {
          donePayload = { messageId: assistantId, content: "" };
        }
      }
      boundary = buffer.indexOf("\n\n");
    }
  }

  if (donePayload) {
    onComplete(donePayload);
  }

  return { ok: true };
}

function parseSseEvent(input: string) {
  const lines = input.split("\n");
  let eventType = "message";
  let data = "";

  for (const line of lines) {
    if (line.startsWith("event:")) {
      eventType = line.slice(6).trim();
    } else if (line.startsWith("data:")) {
      data += line.slice(5).trimStart();
    }
  }

  return { event: eventType, data };
}

function streamAssistantResponse({
  content,
  messageId,
}: {
  content: string;
  messageId: string;
}) {
  const encoder = new TextEncoder();
  const chunks = chunkForStreaming(content);

  const stream = new ReadableStream({
    start(controller) {
      let index = 0;
      const enqueue = () => {
        if (index < chunks.length) {
          const payload = JSON.stringify({ chunk: chunks[index] });
          controller.enqueue(
            encoder.encode(`event: chunk\ndata: ${payload}\n\n`),
          );
          index += 1;
          setTimeout(enqueue, 120);
        } else {
          const payload = JSON.stringify({ messageId, content });
          controller.enqueue(
            encoder.encode(`event: done\ndata: ${payload}\n\n`),
          );
          controller.close();
        }
      };
      enqueue();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Assistant-Message-Id": messageId,
    },
  });
}

function chunkForStreaming(content: string) {
  const chunkSize = 220;
  const chunks: string[] = [];
  for (let index = 0; index < content.length; index += chunkSize) {
    chunks.push(content.slice(index, index + chunkSize));
  }

  return chunks;
}

export { RouteErrorBoundary as ErrorBoundary } from "~/components/ui/error-boundary";
