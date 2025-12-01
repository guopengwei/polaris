import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { MessageSquareIcon, SparklesIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { data, useLoaderData } from "react-router";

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
import {
  type AssistantThreadSummary,
  getAssistantThreadMessages,
  listAssistantThreads,
} from "~/lib/services/assistant-workspace.server";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import { ensureFeatureAccess } from "~/lib/services/support-workspace-features.server";

type LoaderData = {
  patientId: string;
  threads: AssistantThreadSummary[];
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

  return data<LoaderData>({
    patientId,
    threads,
    canManage: context.canManage,
  });
}

export default function SupportPatientAssistantRoute() {
  const { patientId, threads } = useLoaderData<typeof loader>();
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(
    threads[0]?.id ?? null,
  );

  const selectedThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? null,
    [threads, selectedThreadId],
  );

  return (
    <div className="space-y-6">
      <Alert>
        <AlertTitle>
          <MessageSquareIcon className="mr-2 inline size-4" />
          Patient AI Assistant Conversations (Read-Only)
        </AlertTitle>
        <AlertDescription>
          You are viewing the patient's AI assistant conversation history.
          Support team members cannot send messages on behalf of the patient.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SparklesIcon className="size-5" />
            AI Assistant
          </CardTitle>
          <CardDescription>
            View the patient's conversations with the AI assistant.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {threads.length === 0 ? (
            <div className="text-center text-muted-foreground">
              The patient has not started any AI assistant conversations yet.
            </div>
          ) : (
            <div className="flex gap-6">
              {/* Thread List Sidebar */}
              <div className="w-64 shrink-0">
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm">Conversations</h3>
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
                          onClick={() => setSelectedThreadId(thread.id)}
                        >
                          <div className="truncate">
                            <div className="truncate font-medium text-sm">
                              {thread.title || "Untitled conversation"}
                            </div>
                            <div className="text-muted-foreground text-xs">
                              {formatDistanceToNowStrict(
                                parseISO(thread.startedAt),
                                { addSuffix: true },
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
                  <ThreadView thread={selectedThread} patientId={patientId} />
                ) : (
                  <div className="text-center text-muted-foreground">
                    Select a conversation to view messages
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
  patientId,
}: {
  thread: AssistantThreadSummary;
  patientId: string;
}) {
  const [messages, setMessages] = useState<Awaited<
    ReturnType<typeof getAssistantThreadMessages>
  > | null>(null);
  const [loading, setLoading] = useState(false);

  // Load messages when thread changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setMessages(null);

    getAssistantThreadMessages(patientId, thread.id)
      .then((msgs) => {
        if (!cancelled) {
          setMessages(msgs);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error("Failed to load thread messages:", error);
          setMessages([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [thread.id, patientId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">Loading messages...</div>
      </div>
    );
  }

  if (!messages || messages.length === 0) {
    return (
      <div className="text-center text-muted-foreground">
        No messages in this conversation.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-lg">
          {thread.title || "Untitled conversation"}
        </h3>
        <p className="text-muted-foreground text-sm">
          Started{" "}
          {formatDistanceToNowStrict(parseISO(thread.startedAt), {
            addSuffix: true,
          })}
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
          This is a read-only view of the patient's conversation. Support team
          cannot send messages in this thread.
        </AlertDescription>
      </Alert>
    </div>
  );
}
