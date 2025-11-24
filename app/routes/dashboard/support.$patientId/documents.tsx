import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { useEffect, useState } from "react";
import type { LoaderFunctionArgs } from "react-router";
import { data, Link, useFetcher, useLoaderData, useParams } from "react-router";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet";
import { Textarea } from "~/components/ui/textarea";
import { logWorkspaceView } from "~/lib/services/audit-log.server";
import type { PatientDocumentSummary } from "~/lib/services/patient-dashboard.server";
import { canManageSupportPatient } from "~/lib/services/support-patient-access.server";
import {
  getSupportPatientDocuments,
  type SupportDocumentDetail,
} from "~/lib/services/support-patient-documents.server";
import { requireSupportWorkspaceUser } from "~/lib/services/support-workspace-access.server";

type LoaderData = {
  documents: PatientDocumentSummary[];
  canManage: boolean;
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const patientId = params.patientId;
  if (!patientId) {
    throw new Response("Patient ID is required", { status: 400 });
  }

  const user = await requireSupportWorkspaceUser(request, patientId);
  const canManage = await canManageSupportPatient({
    patientId,
    userId: user.id,
    userRole: user.role as
      | "admin"
      | "patient"
      | "caregiver_support"
      | "caregiver_family_doctor"
      | "caregiver_oncologist",
  });

  const documents = await getSupportPatientDocuments(patientId, { limit: 20 });

  // Log workspace view
  await logWorkspaceView({
    actorId: user.id,
    patientId,
    tab: "documents",
  });

  return data<LoaderData>({ documents, canManage });
}

export default function SupportPatientDocumentsRoute() {
  const { documents, canManage } = useLoaderData<typeof loader>();
  return <DocumentsTab documents={documents} canManage={canManage} />;
}

function DocumentsTab({
  documents,
  canManage,
}: {
  documents: PatientDocumentSummary[];
  canManage: boolean;
}) {
  const [selected, setSelected] = useState<PatientDocumentSummary | null>(null);
  const params = useParams();
  const patientId = params.patientId ?? null;
  const detailFetcher = useFetcher<{
    detail: SupportDocumentDetail;
    canManage: boolean;
  }>();
  const previewPath =
    selected && patientId
      ? `/dashboard/support/${patientId}/documents/${selected.id}/preview`
      : null;

  useEffect(() => {
    if (previewPath) {
      detailFetcher.load(previewPath);
    }
  }, [previewPath, detailFetcher]);

  const previewDetail = detailFetcher.data?.detail ?? null;
  const previewManage = detailFetcher.data?.canManage ?? canManage;
  const isDetailLoading =
    !!selected && (!previewDetail || detailFetcher.state !== "idle");

  const closePreview = () => setSelected(null);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Document library</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {documents.length === 0 ? (
            <p className="text-muted-foreground">
              No documents available. Encourage the patient to upload records.
            </p>
          ) : (
            documents.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelected(doc)}
                className="w-full rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-left transition hover:border-border"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">
                      {doc.title ?? "Untitled document"}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-2 text-muted-foreground text-xs">
                      <span>{doc.documentType ?? "Uncategorized"}</span>
                      <span>•</span>
                      <span>{formatRelative(doc.uploadedAt)}</span>
                    </div>
                  </div>
                  <Badge variant="outline" className="uppercase">
                    {doc.status}
                  </Badge>
                </div>
              </button>
            ))
          )}
          <Link
            to="/dashboard/documents"
            className="text-primary text-sm underline underline-offset-4"
          >
            Go to full document workspace
          </Link>
        </CardContent>
      </Card>
      <DocumentPreviewSheet
        document={selected}
        open={selected !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) closePreview();
        }}
        canManage={previewManage}
        detail={previewDetail}
        isLoading={isDetailLoading}
        resourcePath={previewPath}
        onRefresh={() => {
          if (previewPath) {
            detailFetcher.load(previewPath);
          }
        }}
      />
    </>
  );
}

function DocumentPreviewSheet({
  document,
  open,
  onOpenChange,
  canManage,
  detail,
  isLoading,
  resourcePath,
  onRefresh,
}: {
  document: PatientDocumentSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canManage: boolean;
  detail: SupportDocumentDetail | null;
  isLoading: boolean;
  resourcePath: string | null;
  onRefresh: () => void;
}) {
  const actionFetcher = useFetcher<{
    status: "success" | "error";
    message?: string;
  }>();
  const annotations = detail?.annotations ?? [];
  const insight = detail?.insight;
  const latestJob = detail?.jobs?.[0] ?? null;
  const [noteDraft, setNoteDraft] = useState("");

  useEffect(() => {
    if (
      actionFetcher.state === "idle" &&
      actionFetcher.data?.status === "success"
    ) {
      onRefresh();
      setNoteDraft("");
    }
  }, [actionFetcher.state, actionFetcher.data, onRefresh]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset note when the document changes
  useEffect(() => {
    setNoteDraft("");
  }, [document?.id]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full flex-col gap-0 sm:max-w-xl"
      >
        {document ? (
          <>
            <SheetHeader className="border-border/60 border-b pb-4">
              <SheetTitle>{document.title ?? "Untitled document"}</SheetTitle>
              <SheetDescription>
                Uploaded {formatRelative(document.uploadedAt)} ·{" "}
                {document.documentType ?? "Uncategorized"}
              </SheetDescription>
              <div className="flex gap-2">
                <Badge variant="outline" className="uppercase">
                  {document.status}
                </Badge>
                <Badge variant="secondary">{document.priority}</Badge>
                <Badge variant="secondary">{document.sourceType}</Badge>
              </div>
            </SheetHeader>
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm">
                <div className="rounded-lg border border-border/60 p-3">
                  <p className="font-semibold text-muted-foreground text-xs uppercase">
                    Metadata
                  </p>
                  <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                    <MetadataRow
                      label="Type"
                      value={document.documentType ?? "Uncategorized"}
                    />
                    <MetadataRow label="Source" value={document.sourceType} />
                    <MetadataRow label="Priority" value={document.priority} />
                    <MetadataRow
                      label="Uploaded"
                      value={formatRelative(document.uploadedAt)}
                    />
                  </div>
                </div>
                {isLoading && !detail ? (
                  <div className="rounded-lg border border-border/60 p-3 text-muted-foreground">
                    Loading document insights…
                  </div>
                ) : null}
                {detail && insight ? (
                  <div className="rounded-lg border border-border/60 p-3">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-muted-foreground text-xs uppercase">
                        AI summary
                      </p>
                      {insight.reviewedAt ? (
                        <Badge variant="secondary" className="text-xs">
                          Approved
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm">
                      {insight.summary ?? "Summary pending."}
                    </p>
                    {insight.highlights.length > 0 ? (
                      <ul className="mt-3 list-disc space-y-1 pl-4 text-sm">
                        {insight.highlights.map((highlight) => (
                          <li key={highlight}>{highlight}</li>
                        ))}
                      </ul>
                    ) : null}
                    {canManage &&
                    !insight.reviewedAt &&
                    latestJob &&
                    resourcePath ? (
                      <div className="mt-3 border-border/60 border-t pt-3">
                        <actionFetcher.Form method="post" action={resourcePath}>
                          <input
                            type="hidden"
                            name="_intent"
                            value="approve-extraction"
                          />
                          <input
                            type="hidden"
                            name="jobId"
                            value={latestJob.id}
                          />
                          <Button
                            type="submit"
                            size="sm"
                            variant="outline"
                            disabled={actionFetcher.state !== "idle"}
                          >
                            {actionFetcher.state !== "idle"
                              ? "Approving..."
                              : "Approve AI extraction"}
                          </Button>
                        </actionFetcher.Form>
                        <p className="mt-2 text-muted-foreground text-xs">
                          Review and approve the AI-generated summary and
                          highlights before they're finalized.
                        </p>
                      </div>
                    ) : null}
                    {insight.reviewedAt && insight.reviewedBy ? (
                      <p className="mt-2 text-muted-foreground text-xs">
                        Reviewed {formatRelative(insight.reviewedAt)} by support
                        team
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {detail && latestJob ? (
                  <div className="rounded-lg border border-border/60 p-3">
                    <p className="font-semibold text-muted-foreground text-xs uppercase">
                      Processing status
                    </p>
                    <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                      <MetadataRow
                        label="Job status"
                        value={latestJob.status}
                      />
                      <MetadataRow
                        label="Stage"
                        value={latestJob.currentStage ?? "queued"}
                      />
                      <MetadataRow
                        label="Queued"
                        value={
                          latestJob.queuedAt
                            ? formatRelative(latestJob.queuedAt)
                            : "—"
                        }
                      />
                      <MetadataRow
                        label="Completed"
                        value={
                          latestJob.completedAt
                            ? formatRelative(latestJob.completedAt)
                            : "Processing"
                        }
                      />
                    </div>
                    {latestJob.lastError ? (
                      <p className="mt-2 text-destructive text-xs">
                        Last error: {latestJob.lastError}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {detail ? (
                  <div className="rounded-lg border border-border/60 p-3">
                    <p className="font-semibold text-muted-foreground text-xs uppercase">
                      Internal notes
                    </p>
                    {canManage && resourcePath ? (
                      <actionFetcher.Form
                        method="post"
                        action={resourcePath}
                        className="mt-3 space-y-2"
                      >
                        <input type="hidden" name="_intent" value="add-note" />
                        <Textarea
                          name="body"
                          placeholder="Add internal note…"
                          rows={3}
                          value={noteDraft}
                          onChange={(event) =>
                            setNoteDraft(event.currentTarget.value)
                          }
                        />
                        <Button
                          type="submit"
                          size="sm"
                          disabled={
                            actionFetcher.state !== "idle" ||
                            noteDraft.trim().length === 0
                          }
                        >
                          Save note
                        </Button>
                      </actionFetcher.Form>
                    ) : null}
                    <div className="mt-3 space-y-3">
                      {annotations.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                          No notes yet.
                        </p>
                      ) : (
                        annotations.map((annotation) => (
                          <div
                            key={annotation.id}
                            className="rounded-lg border border-border/60 p-2"
                          >
                            <p className="text-sm">{annotation.body}</p>
                            <p className="mt-1 text-muted-foreground text-xs">
                              {annotation.authorId
                                ? `Author: ${annotation.authorId}`
                                : "Support team"}{" "}
                              · {formatRelative(annotation.createdAt)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
              <div className="border-border/60 border-t bg-muted/10 p-4">
                {actionFetcher.data?.message ? (
                  <p
                    className={`mb-2 text-xs ${
                      actionFetcher.data.status === "success"
                        ? "text-muted-foreground"
                        : "text-destructive"
                    }`}
                  >
                    {actionFetcher.data.message}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button asChild>
                    <Link to={`/dashboard/documents/${document.id}`}>
                      Open full details
                    </Link>
                  </Button>
                  {canManage && resourcePath ? (
                    <>
                      <actionFetcher.Form method="post" action={resourcePath}>
                        <input
                          type="hidden"
                          name="_intent"
                          value="update-status"
                        />
                        <input type="hidden" name="status" value="ready" />
                        <Button
                          type="submit"
                          variant="secondary"
                          disabled={actionFetcher.state !== "idle"}
                        >
                          Mark ready
                        </Button>
                      </actionFetcher.Form>
                      <actionFetcher.Form method="post" action={resourcePath}>
                        <input
                          type="hidden"
                          name="_intent"
                          value="update-status"
                        />
                        <input
                          type="hidden"
                          name="status"
                          value="needs_follow_up"
                        />
                        <Button
                          type="submit"
                          variant="outline"
                          disabled={actionFetcher.state !== "idle"}
                        >
                          Flag follow-up
                        </Button>
                      </actionFetcher.Form>
                    </>
                  ) : null}
                </div>
                {!canManage ? (
                  <p className="mt-2 text-muted-foreground text-xs">
                    You can inspect this document, but only editors can approve
                    AI extractions or update metadata.
                  </p>
                ) : null}
              </div>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function MetadataRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-muted-foreground text-xs uppercase">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function formatRelative(value: string | null | undefined) {
  if (!value) return "unknown";
  try {
    return formatDistanceToNowStrict(parseISO(value), { addSuffix: true });
  } catch {
    return "recently";
  }
}
