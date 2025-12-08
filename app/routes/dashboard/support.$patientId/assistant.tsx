import type { Locale } from "date-fns";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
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
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Separator } from "~/components/ui/separator";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { getDateFnsLocale } from "~/lib/i18n/date-fns";
import {
  type AssistantThreadSummary,
  getAssistantThreadMessages,
  listAssistantThreads,
} from "~/lib/services/assistant-workspace.server";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";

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
    throw new Response("Patient ID is required", { status: 400 });
  }

  const context = await ensureFeatureAccess({
    request,
    patientId,
    feature: "assistant",
    requireManage: false,
  });

  // Log workspace view
  await logWorkspaceView({
    actorId: context.user.id,
    patientId,
    tab: "assistant",
  });

  const threads = await listAssistantThreads(patientId);

  // Get selected thread from URL search params
  const url = new URL(request.url);
  const threadParam = url.searchParams.get("thread");
  const selectedThreadId = threadParam ?? threads[0]?.id ?? null;

  // Load messages for the selected thread
  let messages: ThreadMessage[] = [];
  if (selectedThreadId) {
    try {
      messages = await getAssistantThreadMessages(patientId, selectedThreadId);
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
  const t = useTranslations().supportWorkspace?.assistant;
  const { language } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dateFnsLocale = useMemo(() => getDateFnsLocale(language), [language]);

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
    <div className="space-y-6">
      <Alert>
        <AlertTitle>
          <MessageSquareIcon className="mr-2 inline size-4" />
          {t?.bannerTitle ?? "Patient AI Assistant Conversations (Read-Only)"}
        </AlertTitle>
        <AlertDescription>
          {t?.bannerDescription ??
            "You are viewing the patient's AI assistant conversation history. Support team members cannot send messages on behalf of the patient."}
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SparklesIcon className="size-5" />
            {t?.cardTitle ?? "AI Assistant"}
          </CardTitle>
          <CardDescription>
            {t?.cardDescription ??
              "View the patient's conversations with the AI assistant."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {threads.length === 0 ? (
            <div className="text-center text-muted-foreground">
              {t?.empty ??
                "The patient has not started any AI assistant conversations yet."}
            </div>
          ) : (
            <div className="flex gap-6">
              {/* Thread List Sidebar */}
              <div className="w-64 shrink-0">
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">
                    {t?.sidebarTitle ?? "Conversations"}
                  </h3>
                  <ScrollArea className="h-96">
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
                          <div className="truncate">
                            <div className="truncate font-medium text-sm">
                              {thread.title ||
                                t?.threadFallbackTitle ||
                                "Untitled conversation"}
                            </div>
                            <div className="text-muted-foreground text-xs">
                              {formatDistanceToNowStrict(
                                parseISO(thread.startedAt),
                                { addSuffix: true, locale: dateFnsLocale },
                              )}
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              </div>

              <Separator orientation="vertical" className="h-auto" />

              {/* Thread Messages */}
              <div className="flex-1">
                {selectedThread ? (
                  <ThreadView
                    thread={selectedThread}
                    messages={messages}
                    locale={dateFnsLocale}
                  />
                ) : (
                  <div className="text-center text-muted-foreground">
                    {t?.selectThread ??
                      "Select a conversation to view messages"}
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ThreadView({
  thread,
  messages,
  locale,
}: {
  thread: AssistantThreadSummary;
  messages: ThreadMessage[];
  locale: Locale;
}) {
  const t = useTranslations().supportWorkspace?.assistant;
  if (messages.length === 0) {
    return (
      <div className="text-center text-muted-foreground">
        {t?.noMessages ?? "No messages in this conversation."}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-lg">
          {thread.title || t?.threadFallbackTitle || "Untitled conversation"}
        </h3>
        <p className="text-muted-foreground text-sm">
          {(t?.startedTemplate ?? "Started {distance}").replace(
            "{distance}",
            formatDistanceToNowStrict(parseISO(thread.startedAt), {
              addSuffix: true,
              locale,
            }),
          )}
        </p>
      </div>

      <ScrollArea className="h-[600px] pr-4">
        <div className="space-y-6">
          {messages.map((message) => (
            <Message key={message.id} from={message.role}>
              <MessageContent>
                <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                  {message.content}
                </div>
              </MessageContent>
            </Message>
          ))}
        </div>
      </ScrollArea>

      <Alert className="bg-muted">
        <AlertDescription className="text-xs">
          {t?.readOnlyNote ??
            "This is a read-only view of the patient's conversation. Support team cannot send messages in this thread."}
        </AlertDescription>
      </Alert>
    </div>
  );
}
