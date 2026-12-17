import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle,
  FileText,
  Images,
  Loader2,
  ShieldCheck,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import {
  type DragEvent,
  type FormEvent,
  useCallback,
  useId,
  useState,
} from "react";
import { useTranslations } from "~/lib/i18n/context";
import type {
  DocumentUploadPanelProps,
  UploadEntry,
} from "./document-upload-panel.types";
import {
  DOCUMENT_ACCEPT_ATTR,
  HEIC_NORMALIZATION_LABEL,
  MAX_FILE_SIZE_MB,
  RECOVERY_PAGE_ACCEPT_ATTR,
  useDocumentUploadSession,
} from "./use-document-upload-session";
export function DocumentUploadPanel(props: DocumentUploadPanelProps) {
  const fields = props.getAdditionalFormFields?.() ?? null;
  const scope = JSON.stringify([
    props.targetPatientId,
    props.uploadEndpoint,
    props.recoveredReportEndpoint,
    fields,
  ]);
  return (
    <ScopedDocumentUploadPanel
      key={scope}
      {...props}
      getAdditionalFormFields={() => fields}
    />
  );
}

function ScopedDocumentUploadPanel(props: DocumentUploadPanelProps) {
  const {
    documentsBasePath = "/dashboard/documents",
    showDetailLinks = true,
    disabled = false,
    showFeatures = true,
    singleSubmission = false,
    maxFileSizeMb = MAX_FILE_SIZE_MB,
  } = props;
  const {
    uploadList,
    draft,
    recoveryBlocked,
    canRetryDraft,
    queueFiles,
    appendRecoveryPages,
    removeRecoveryPage,
    moveRecoveryPage,
    startRecoveredReportUpload,
    retryUpload,
    cancelUpload,
  } = useDocumentUploadSession(props);
  const fileInputId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [mode, setMode] = useState<"single" | "multipage">("single");
  const translations = useTranslations();
  const tu = translations.dashboard.documents.upload;
  const busy = singleSubmission && uploadList.some(isUploading);
  const reportBusy =
    busy ||
    uploadList.some((entry) => entry.recoveredReport && isUploading(entry));
  const inputDisabled = disabled || (mode === "multipage" ? reportBusy : busy);
  const handleFileSelect = useCallback(
    (event: FormEvent<HTMLInputElement>) => {
      const files = Array.from(event.currentTarget.files ?? []);
      event.currentTarget.value = "";
      if (files.length === 0) return;
      if (mode === "multipage") {
        void appendRecoveryPages(files);
      } else {
        queueFiles(files);
      }
    },
    [appendRecoveryPages, mode, queueFiles],
  );

  const handleDrag = useCallback((event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.type === "dragenter" || event.type === "dragover") {
      setIsDragging(true);
    } else if (event.type === "dragleave") {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLLabelElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDragging(false);
      if (inputDisabled) return;
      if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
        if (mode === "multipage") {
          void appendRecoveryPages(event.dataTransfer.files);
        } else {
          queueFiles(event.dataTransfer.files);
        }
      }
    },
    [appendRecoveryPages, inputDisabled, mode, queueFiles],
  );

  const acceptAttr =
    mode === "multipage" ? RECOVERY_PAGE_ACCEPT_ATTR : DOCUMENT_ACCEPT_ATTR;
  const dropIcon =
    mode === "multipage" ? (
      <Images className="mx-auto mb-4 size-10 text-muted-foreground" />
    ) : (
      <UploadCloud className="mx-auto mb-4 size-10 text-muted-foreground" />
    );

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border/60 bg-muted/10 p-4">
      <div className="inline-flex w-fit rounded-md border border-border bg-background p-1">
        <button
          type="button"
          aria-pressed={mode === "single"}
          className={`rounded px-3 py-1.5 font-medium text-sm transition ${
            mode === "single"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
          disabled={singleSubmission && draft.length > 0}
          onClick={() => setMode("single")}
        >
          {tu.modes.single}
        </button>
        <button
          type="button"
          aria-pressed={mode === "multipage"}
          className={`rounded px-3 py-1.5 font-medium text-sm transition ${
            mode === "multipage"
              ? "bg-primary text-primary-foreground shadow-xs"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
          onClick={() => setMode("multipage")}
        >
          {tu.modes.multipage}
        </button>
      </div>

      <div>
        <input
          id={fileInputId}
          type="file"
          accept={acceptAttr}
          multiple={mode === "multipage" || !singleSubmission}
          disabled={inputDisabled}
          className="peer sr-only"
          onChange={handleFileSelect}
        />
        <label
          htmlFor={fileInputId}
          aria-disabled={inputDisabled || undefined}
          className={`group block w-full rounded-lg border-2 border-dashed p-6 text-center transition peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-ring/50 peer-focus-visible:ring-offset-2 ${
            inputDisabled
              ? "cursor-not-allowed opacity-60"
              : "cursor-pointer hover:border-primary/60"
          } ${
            isDragging
              ? "border-primary bg-primary/5"
              : "border-border/70 bg-background"
          }`}
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
        >
          {dropIcon}
          <span className="block text-muted-foreground text-sm">
            {mode === "multipage"
              ? tu.recoveredReport.description
              : tu.dragDrop}{" "}
            <span className="font-semibold text-link underline-offset-2 group-hover:underline">
              {mode === "multipage" ? tu.recoveredReport.addPages : tu.browse}
            </span>
          </span>
          <span className="mt-2 block text-muted-foreground text-xs">
            {mode === "multipage"
              ? tu.recoveredReport.maxPagesMessage
              : tu.acceptsTemplate.replace(
                  "{size}",
                  String(maxFileSizeMb),
                )}{" "}
            · {HEIC_NORMALIZATION_LABEL}
          </span>
        </label>
      </div>

      {mode === "multipage" ? (
        <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-background p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">{tu.recoveredReport.title}</p>
              <p className="text-muted-foreground text-sm">
                {tu.recoveredReport.description}
              </p>
            </div>
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground text-sm shadow-xs transition hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
              disabled={
                disabled || reportBusy || recoveryBlocked || draft.length < 2
              }
              onClick={startRecoveredReportUpload}
            >
              {tu.recoveredReport.upload}
            </button>
          </div>
          {draft.length < 2 ? (
            <p className="text-muted-foreground text-sm">
              {tu.recoveredReport.minPagesMessage}
            </p>
          ) : null}
          {draft.length > 0 ? (
            <ol className="grid gap-2">
              {draft.map(({ id, file, status, error }, index) => (
                <li
                  key={id}
                  className="flex items-center justify-between gap-3 rounded-md border border-border/60 p-2"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-sm">
                      {tu.recoveredReport.pageLabelTemplate.replace(
                        "{page}",
                        String(index + 1),
                      )}
                    </p>
                    <p className="truncate text-muted-foreground text-xs">
                      {file.name}
                    </p>
                    {status === "preparing" ? (
                      <output className="text-sm">
                        {translations.common.status.processing}
                      </output>
                    ) : null}
                    {status === "failed" ? (
                      <p role="alert" className="text-destructive text-sm">
                        {error}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={tu.recoveredReport.moveEarlier}
                      className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                      disabled={reportBusy || index === 0}
                      onClick={() => moveRecoveryPage(index, -1)}
                    >
                      <ArrowUp aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={tu.recoveredReport.moveLater}
                      className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                      disabled={reportBusy || index === draft.length - 1}
                      onClick={() => moveRecoveryPage(index, 1)}
                    >
                      <ArrowDown aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={tu.recoveredReport.removePage}
                      className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-destructive"
                      disabled={reportBusy}
                      onClick={() => removeRecoveryPage(index)}
                    >
                      <Trash2 aria-hidden />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : null}

      {showFeatures ? (
        <div className="grid gap-4 text-sm md:grid-cols-2">
          <div className="flex items-start gap-3 rounded-lg border border-border/50 bg-background p-3">
            <FileText className="mt-1 size-5 text-primary" />
            <div>
              <p className="font-semibold">{tu.features.triage.title}</p>
              <p className="text-muted-foreground">
                {tu.features.triage.description}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-lg border border-border/50 bg-background p-3">
            <ShieldCheck className="mt-1 size-5 text-emerald-500" />
            <div>
              <p className="font-semibold">{tu.features.storage.title}</p>
              <p className="text-muted-foreground">
                {tu.features.storage.description}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {uploadList.length > 0 ? (
        <div className="space-y-2 rounded-lg border border-border/60 bg-background p-3">
          {uploadList.map((entry) => (
            <UploadRow
              key={entry.id}
              entry={entry}
              documentsBasePath={documentsBasePath}
              showDetailLinks={showDetailLinks}
              retryDisabled={
                disabled ||
                !canRetryDraft(entry.id) ||
                (entry.recoveredReport ? reportBusy : busy)
              }
              onRetry={() => retryUpload(entry.id)}
              onCancel={() => cancelUpload(entry.id)}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

function isUploading(entry: UploadEntry) {
  return entry.status === "pending" || entry.status === "uploading";
}

function UploadRow({
  entry,
  documentsBasePath,
  showDetailLinks,
  retryDisabled,
  onRetry,
  onCancel,
}: {
  entry: UploadEntry;
  documentsBasePath: string;
  showDetailLinks: boolean;
  retryDisabled: boolean;
  onRetry: () => void;
  onCancel: () => void;
}) {
  const translations = useTranslations();
  const t = translations.dashboard.documents.upload.messages.duplicate;
  const retryLabel = translations.dashboard.documents.list.error.retryLabel;
  const cancelLabel = translations.common.actions.cancel;
  const statusLabel = {
    uploading: translations.common.status.processing,
    pending: translations.common.status.pending,
    success: translations.common.status.success,
    error: translations.common.status.failed,
    duplicate: translations.common.status.warning,
  }[entry.status];
  const statusIcon = {
    uploading: (
      <Loader2
        className="size-4 animate-spin text-primary motion-reduce:animate-none"
        aria-hidden="true"
      />
    ),
    pending: (
      <Loader2
        className="size-4 animate-spin text-primary motion-reduce:animate-none"
        aria-hidden="true"
      />
    ),
    success: (
      <CheckCircle className="size-4 text-emerald-500" aria-hidden="true" />
    ),
    error: <XCircle className="size-4 text-destructive" aria-hidden="true" />,
    duplicate: (
      <AlertTriangle className="size-4 text-amber-500" aria-hidden="true" />
    ),
  }[entry.status];

  const progressBarColor = {
    error: "bg-destructive",
    success: "bg-emerald-500",
    duplicate: "bg-amber-500",
    uploading: "bg-primary",
    pending: "bg-primary",
  }[entry.status];
  const isInProgress = isUploading(entry);

  return (
    <div
      className="space-y-2 rounded border border-border/60 p-3 text-sm"
      aria-busy={isInProgress}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-medium">{entry.fileName}</p>
          <p className="text-muted-foreground text-xs">
            {formatBytes(entry.size)}
          </p>
        </div>
        <output
          className="flex items-center gap-2"
          aria-live="polite"
          aria-atomic="true"
        >
          <span className="sr-only">
            {entry.fileName}: {statusLabel}
          </span>
          {statusIcon}
        </output>
      </div>
      <div
        className="h-1.5 w-full rounded-full bg-muted"
        role="progressbar"
        aria-label={entry.fileName}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={entry.progress}
        aria-valuetext={`${statusLabel}: ${entry.progress}%`}
      >
        <div
          className={`h-1.5 rounded-full ${progressBarColor} transition`}
          style={{ width: `${entry.progress}%` }}
        />
      </div>
      {entry.status === "duplicate" ? (
        <p className="flex items-center gap-2 text-amber-600 text-xs">
          <AlertTriangle className="size-3" aria-hidden="true" />
          {t.alreadyUploadedInline}{" "}
          {showDetailLinks && entry.existingDocumentId ? (
            <a
              href={`${documentsBasePath}/${entry.existingDocumentId}`}
              className="underline hover:no-underline"
            >
              {t.viewDocument}
            </a>
          ) : null}
        </p>
      ) : null}
      {entry.error ? (
        <p className="flex items-center gap-2 text-destructive text-xs">
          <AlertTriangle className="size-3" aria-hidden="true" />
          {entry.error}
        </p>
      ) : null}
      {entry.warning ? (
        <p className="flex items-center gap-2 text-amber-600 text-xs">
          <AlertTriangle className="size-3" aria-hidden="true" />
          {entry.warning}
        </p>
      ) : null}
      {entry.status === "error" || isInProgress ? (
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {entry.status === "error" ? (
            <button
              type="button"
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground text-sm transition hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
              disabled={retryDisabled}
              onClick={onRetry}
            >
              {retryLabel}
            </button>
          ) : null}
          <button
            type="button"
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-background px-3 py-2 font-medium text-sm transition hover:bg-muted"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
