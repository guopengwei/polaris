import { MessageSquareIcon, SparklesIcon } from "lucide-react";
import { useMemo } from "react";
import type { LoaderFunctionArgs } from "react-router";
import {
  data,
  useLoaderData,
  useNavigate,
  useSearchParams,
} from "react-router";

import { Message, MessageContent } from "~/components/ai-elements/message";
import {
  DASHBOARD_SPLIT_PANE_CLASS_NAME,
  DashboardPage,
} from "~/components/layout/dashboard-shell";
import { PageHeader } from "~/components/layout/page-header";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { ScrollArea } from "~/components/ui/scroll-area";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { isCaregiverRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import {
  type AssistantThreadSummary,
  getAssistantThreadMessages,
  listAssistantThreads,
} from "~/lib/services/assistant-workspace.server";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";
import { cn } from "~/lib/utils";

type ThreadMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
};

type LoaderData = {
  patientId: string;
  threads: AssistantThreadSummary[];
  selectedThreadId: string | null;
  messages: ThreadMessage[];
  canManage: boolean;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response(null, { status: 400 });
  }

  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "assistant",
    requireManage: false,
  });

  const [, { language }] = await Promise.all([
    logWorkspaceView({
      actorId: context.user.id,
      patientId,
      tab: "assistant",
    }),
    resolveRequestLanguage(request),
  ]);
  const assistantCopy = getMergedDictionary(language).dashboard.assistant;
  const access = {
    actorId: context.user.id,
    actorRole: isCaregiverRole(context.user.role)
      ? ("caregiver" as const)
      : ("admin" as const),
  };
  const threads = await listAssistantThreads(patientId, {
    language,
    access,
    copy: {
      threadFallbackTitle: assistantCopy.threadFallbackTitle,
      sessionFromTemplate: assistantCopy.sessionFromTemplate,
    },
  });

  // Get selected thread from URL search params
  const url = new URL(request.url);
  const threadParam = url.searchParams.get("thread");
  const selectedThreadId = threadParam ?? threads[0]?.id ?? null;

  // Load messages for the selected thread
  let messages: ThreadMessage[] = [];
  if (selectedThreadId) {
    try {
      messages = await getAssistantThreadMessages(patientId, selectedThreadId, {
        access,
      });
    } catch (error) {
      console.error("Failed to load thread messages:", error);
      messages = [];
    }
  }

  return data<LoaderData>({
    patientId,
    threads,
    selectedThreadId,
    messages,
    canManage: context.canManage,
  });
}

export default function SupportPatientAssistantRoute() {
  const { threads, selectedThreadId, messages } =
    useLoaderData<typeof loader>();
  const t = useTranslations().supportWorkspace.assistant;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const formatRelativeTime = useRelativeTimeFormatter();

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? null,
    [threads, selectedThreadId],
  );

  const handleSelectThread = (threadId: string) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("thread", threadId);
    navigate(`?${newParams.toString()}`, { replace: true });
  };

  return (
    <DashboardPage presentation="canvas" className="gap-6">
      <Alert>
        <AlertTitle>
          <MessageSquareIcon className="me-2 inline size-4" />
          {t.bannerTitle}
        </AlertTitle>
        <AlertDescription>{t.bannerDescription}</AlertDescription>
      </Alert>

      <PageHeader
        as="h2"
        size="md"
        title={
          <span className="inline-flex items-center gap-2">
            <SparklesIcon className="size-5" aria-hidden />
            {t.cardTitle}
          </span>
        }
        description={t.cardDescription}
      />

      <Card className="flex min-h-0 flex-1 flex-col">
        <CardContent className="flex min-h-0 flex-1 flex-col">
          {threads.length === 0 ? (
            <div className="text-center text-muted-foreground">{t.empty}</div>
          ) : (
            <div
              className={cn(
                DASHBOARD_SPLIT_PANE_CLASS_NAME,
                "min-h-0 flex-1 items-stretch",
              )}
            >
              {/* Thread List Sidebar */}
              <div className="w-full min-w-0">
                <div className="flex min-h-0 flex-col gap-2">
                  <h3 className="font-semibold text-sm">{t.sidebarTitle}</h3>
                  <ScrollArea className="h-56 min-h-0 flex-1">
                    <div className="space-y-2">
                      {threads.map((thread) => (
                        <Button
                          key={thread.id}
                          variant={
                            selectedThreadId === thread.id
                              ? "secondary"
                              : "ghost"
                          }
                          className="w-full justify-start text-left"
                          onClick={() => handleSelectThread(thread.id)}
                        >
                          <MessageSquareIcon className="me-2 size-4 text-muted-foreground" />
                          <div className="truncate">
                            <div className="truncate font-medium text-sm">
                              {thread.title || t.threadFallbackTitle}
                            </div>
                            <div className="text-muted-foreground text-xs">
                              {formatRelativeTime(thread.startedAt)}
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>

              {/* Thread Messages */}
              <div className="flex min-h-0 flex-1 flex-col">
                {selectedThread ? (
                  <ThreadView
                    thread={selectedThread}
                    messages={messages}
                    formatRelativeTime={formatRelativeTime}
                  />
                ) : (
                  <div className="text-center text-muted-foreground">
                    {t.selectThread}
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardPage>
  );
}

function ThreadView({
  thread,
  messages,
  formatRelativeTime,
}: {
  thread: AssistantThreadSummary;
  messages: ThreadMessage[];
  formatRelativeTime: (isoString: string) => string;
}) {
  const t = useTranslations().supportWorkspace.assistant;
  if (messages.length === 0) {
    return (
      <div className="text-center text-muted-foreground">{t.noMessages}</div>
    );
  }

  const startedDistance = formatRelativeTime(thread.startedAt);

  return (
    <div className="flex min-h-0 flex-col gap-4">
      <div>
        <h3 className="font-semibold text-lg">
          {thread.title || t.threadFallbackTitle}
        </h3>
        <p className="text-muted-foreground text-sm">
          {formatTranslation(t.startedTemplate, { distance: startedDistance })}
        </p>
      </div>

      <ScrollArea className="flex-1 pe-4">
        <div className="space-y-6">
          {messages.map((message) => (
            <Message key={message.id} from={message.role}>
              <MessageContent>
                <Markdown>{message.content}</Markdown>
              </MessageContent>
            </Message>
          ))}
        </div>
      </ScrollArea>

      <Alert className="bg-muted">
        <AlertDescription className="text-xs">
          {t.readOnlyNote}
        </AlertDescription>
      </Alert>
    </div>
  );
}
