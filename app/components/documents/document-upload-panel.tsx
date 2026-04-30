import {
  AlertTriangle,
  CheckCircle,
  FileText,
  Loader2,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from "lucide-react";
import {
  type DragEvent,
  type FormEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";

import {
  SUPPORTED_DOCUMENT_MIME_SET,
  SUPPORTED_DOCUMENT_MIME_TYPES,
} from "~/lib/documents/ingest-strategy";
import { useTranslations } from "~/lib/i18n/context";
import type { DocumentMutationResponse } from "~/types/documents";

type UploadStatus = "pending" | "uploading" | "success" | "error" | "duplicate";

type UploadEntry = {
  id: string;
  fileName: string;
  size: number;
  progress: number;
  status: UploadStatus;
  error?: string;
  warning?: string;
  existingDocumentId?: string;
};

const MAX_FILE_SIZE_MB = 50;
const MAX_PARALLEL_DOCUMENT_UPLOADS = 8;

type QueuedUpload = {
  id: string;
  file: File;
};

type DocumentUploadPanelProps = {
  onUploadComplete?: () => void;
  onPaymentRequired?: () => void;
  documentsBasePath?: string;
  targetPatientId?: string;
  showDetailLinks?: boolean;
  uploadEndpoint?: string;
  getAdditionalFormFields?: () => Record<string, string> | null;
  disabled?: boolean;
  disabledMessage?: string;
  showFeatures?: boolean;
};

export function DocumentUploadPanel({
  onUploadComplete,
  onPaymentRequired,
  documentsBasePath = "/dashboard/documents",
  targetPatientId,
  showDetailLinks = true,
  uploadEndpoint = "/api/documents",
  getAdditionalFormFields,
  disabled = false,
  disabledMessage,
  showFeatures = true,
}: DocumentUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const queuedUploadsRef = useRef<QueuedUpload[]>([]);
  const activeUploadCountRef = useRef(0);
  const processQueuedUploadsRef = useRef<() => void>(() => undefined);
  const [uploads, setUploads] = useState<Map<string, UploadEntry>>(new Map());
  const [isDragging, setIsDragging] = useState(false);
  const tu = useTranslations().dashboard.documents.upload;

  const uploadList = useMemo(() => Array.from(uploads.values()), [uploads]);

  const mutateUpload = useCallback(
    (id: string, updater: (entry: UploadEntry) => UploadEntry) => {
      setUploads((prev) => {
        const entry = prev.get(id);
        if (!entry) return prev;
        const next = new Map(prev);
        next.set(id, updater(entry));
        return next;
      });
    },
    [],
  );

  const scheduleRemoval = useCallback((id: string, delay = 4000) => {
    setTimeout(() => {
      setUploads((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Map(prev);
        next.delete(id);
        return next;
      });
    }, delay);
  }, []);

  const enqueueUpload = useCallback(
    (file: File): QueuedUpload | null => {
      const messages = tu.messages;

      if (disabled) {
        if (disabledMessage) {
          toast.error(disabledMessage);
        }
        return null;
      }
      if (!isFileAllowed(file)) {
        toast.error(messages.invalidTypeTemplate.replace("{file}", file.name));
        return null;
      }
      if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        toast.error(
          messages.tooLargeTemplate
            .replace("{file}", file.name)
            .replace("{size}", String(MAX_FILE_SIZE_MB)),
        );
        return null;
      }

      const id = crypto.randomUUID();
      setUploads((prev) =>
        new Map(prev).set(id, {
          id,
          fileName: file.name,
          size: file.size,
          progress: 0,
          status: "pending",
        }),
      );

      return { id, file };
    },
    [disabled, disabledMessage, tu.messages],
  );

  const startUpload = useCallback(
    ({ id, file }: QueuedUpload) => {
      const messages = tu.messages;
      let finished = false;
      const finishUpload = () => {
        if (finished) return;
        finished = true;
        activeUploadCountRef.current = Math.max(
          0,
          activeUploadCountRef.current - 1,
        );
        processQueuedUploadsRef.current();
      };

      mutateUpload(id, (entry) => ({ ...entry, status: "uploading" }));

      const xhr = new XMLHttpRequest();
      xhr.upload.addEventListener("progress", (event) => {
        if (!event.lengthComputable) return;
        const percent = Math.round((event.loaded / event.total) * 100);
        mutateUpload(id, (entry) => ({ ...entry, progress: percent }));
      });

      xhr.addEventListener("load", () => {
        try {
          const { body: response, parseError } = safeParseDocumentResponse(xhr);

          if (!response && parseError) {
            console.warn("Upload response parse failed", parseError);
          }

          if (
            xhr.status >= 200 &&
            xhr.status < 300 &&
            response?.status === "success"
          ) {
            mutateUpload(id, (entry) => ({
              ...entry,
              status: "success",
              progress: 100,
              warning: response?.warnings?.at(0),
            }));
            if (response?.warnings?.length) {
              toast.warning(`${file.name}: ${response.warnings[0]}`);
            } else {
              toast.success(
                messages.successTemplate.replace("{file}", file.name),
              );
            }
            onUploadComplete?.();
            scheduleRemoval(id);
            return;
          }

          // Handle duplicate (409) specially
          if (xhr.status === 409) {
            const duplicateMessage = messages.duplicate.alreadyUploadedToast;
            setUploads((prev) => {
              const newEntry: UploadEntry = {
                id,
                fileName: file.name,
                size: file.size,
                progress: 100,
                status: "duplicate",
                existingDocumentId: response?.existingDocumentId,
              };
              const entry = prev.get(id);
              if (!entry) return new Map(prev).set(id, newEntry);
              return new Map(prev).set(id, { ...entry, ...newEntry });
            });
            toast.warning(`${file.name}: ${duplicateMessage}`);
            scheduleRemoval(id, 3000);
            return;
          }

          if (xhr.status === 402) {
            const paymentMessage =
              response?.message || messages.paymentRequiredToast;
            setUploads((prev) => {
              const entry = prev.get(id);
              const newEntry: UploadEntry = {
                id,
                fileName: file.name,
                size: file.size,
                progress: 100,
                status: "error",
                error: paymentMessage,
              };
              if (!entry) return new Map(prev).set(id, newEntry);
              return new Map(prev).set(id, { ...entry, ...newEntry });
            });
            toast.error(`${file.name}: ${paymentMessage}`);
            onPaymentRequired?.();
            scheduleRemoval(id, 6000);
            return;
          }

          const traceSuffix = response?.traceId
            ? ` (trace ${response.traceId})`
            : "";
          const fallbackUnexpected = messages.unexpectedResponse;
          const fallbackFailed = messages.uploadFailed;
          const message =
            response?.message ||
            (parseError ? fallbackUnexpected : null) ||
            xhr.statusText ||
            fallbackFailed;
          const errorMessage = `${message}${traceSuffix}`;
          if (response?.traceId) {
            console.error("[documents.upload]", {
              traceId: response.traceId,
              status: xhr.status,
            });
          }
          setUploads((prev) => {
            const entry = prev.get(id);
            if (!entry) {
              return new Map(prev).set(id, {
                id,
                fileName: file.name,
                size: file.size,
                progress: 100,
                status: "error",
                error: errorMessage,
              });
            }
            return new Map(prev).set(id, {
              ...entry,
              status: "error",
              error: errorMessage,
            });
          });
          toast.error(`${file.name}: ${errorMessage}`);
          scheduleRemoval(id, 6000);
        } finally {
          finishUpload();
        }
      });

      xhr.addEventListener("error", () => {
        try {
          mutateUpload(id, (entry) => ({
            ...entry,
            status: "error",
            error: messages.unreachable,
          }));
          const fallbackFailed = messages.uploadFailed;
          toast.error(`${file.name}: ${fallbackFailed}`);
          scheduleRemoval(id, 6000);
        } finally {
          finishUpload();
        }
      });

      xhr.addEventListener("abort", () => {
        try {
          mutateUpload(id, (entry) => ({
            ...entry,
            status: "error",
            error: messages.unreachable,
          }));
          toast.error(`${file.name}: ${messages.uploadFailed}`);
          scheduleRemoval(id, 6000);
        } finally {
          finishUpload();
        }
      });

      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", file.name);
      formData.append("documentType", file.type || "");
      if (targetPatientId) {
        formData.append("patientId", targetPatientId);
      }
      const additionalFields = getAdditionalFormFields?.();
      if (additionalFields) {
        for (const [key, value] of Object.entries(additionalFields)) {
          formData.append(key, value);
        }
      }
      try {
        xhr.open("POST", uploadEndpoint);
        xhr.send(formData);
      } catch (error) {
        console.warn("Upload request failed to start", error);
        mutateUpload(id, (entry) => ({
          ...entry,
          status: "error",
          error: messages.unreachable,
        }));
        toast.error(`${file.name}: ${messages.uploadFailed}`);
        scheduleRemoval(id, 6000);
        finishUpload();
      }
    },
    [
      mutateUpload,
      getAdditionalFormFields,
      onPaymentRequired,
      onUploadComplete,
      scheduleRemoval,
      targetPatientId,
      tu.messages,
      uploadEndpoint,
    ],
  );

  const processQueuedUploads = useCallback(() => {
    while (
      activeUploadCountRef.current < MAX_PARALLEL_DOCUMENT_UPLOADS &&
      queuedUploadsRef.current.length > 0
    ) {
      const upload = queuedUploadsRef.current.shift();
      if (!upload) return;
      activeUploadCountRef.current += 1;
      startUpload(upload);
    }
  }, [startUpload]);

  processQueuedUploadsRef.current = processQueuedUploads;

  const queueFiles = useCallback(
    (files: FileList | File[]) => {
      const queuedUploads = Array.from(files).flatMap((file) => {
        const upload = enqueueUpload(file);
        return upload ? [upload] : [];
      });
      if (queuedUploads.length === 0) return;
      queuedUploadsRef.current.push(...queuedUploads);
      processQueuedUploads();
    },
    [enqueueUpload, processQueuedUploads],
  );

  const handleFileSelect = useCallback(
    (event: FormEvent<HTMLInputElement>) => {
      const files = event.currentTarget.files;
      if (!files) return;
      queueFiles(files);
      event.currentTarget.value = "";
    },
    [queueFiles],
  );

  const handleDrag = useCallback((event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.type === "dragenter" || event.type === "dragover") {
      setIsDragging(true);
    } else if (event.type === "dragleave") {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDragging(false);
      if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
        queueFiles(event.dataTransfer.files);
      }
    },
    [queueFiles],
  );

  const acceptAttr = SUPPORTED_DOCUMENT_MIME_TYPES.join(",");

  return (
    <section className="space-y-4 rounded-lg border border-border/60 bg-muted/10 p-4">
      <button
        type="button"
        className={`w-full rounded-lg border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? "border-primary bg-primary/5"
            : "border-border/70 bg-background"
        }`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptAttr}
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />
        <UploadCloud className="mx-auto mb-4 size-10 text-muted-foreground" />
        <p className="text-muted-foreground text-sm">
          {tu.dragDrop}{" "}
          <span className="font-semibold text-primary underline-offset-2 hover:underline">
            {tu.browse}
          </span>
        </p>
        <p className="mt-2 text-muted-foreground text-xs">
          {tu.acceptsTemplate.replace("{size}", String(MAX_FILE_SIZE_MB))}
        </p>
      </button>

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
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

function UploadRow({
  entry,
  documentsBasePath,
  showDetailLinks,
}: {
  entry: UploadEntry;
  documentsBasePath: string;
  showDetailLinks: boolean;
}) {
  const t = useTranslations().dashboard.documents.upload.messages.duplicate;
  const statusIcon = {
    uploading: (
      <Loader2 className="size-4 animate-spin text-primary motion-reduce:animate-none" />
    ),
    pending: (
      <Loader2 className="size-4 animate-spin text-primary motion-reduce:animate-none" />
    ),
    success: <CheckCircle className="size-4 text-emerald-500" />,
    error: <XCircle className="size-4 text-destructive" />,
    duplicate: <AlertTriangle className="size-4 text-amber-500" />,
  }[entry.status];

  const progressBarColor = {
    error: "bg-destructive",
    success: "bg-emerald-500",
    duplicate: "bg-amber-500",
    uploading: "bg-primary",
    pending: "bg-primary",
  }[entry.status];

  return (
    <div className="space-y-2 rounded border border-border/60 p-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-medium">{entry.fileName}</p>
          <p className="text-muted-foreground text-xs">
            {formatBytes(entry.size)}
          </p>
        </div>
        {statusIcon}
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted">
        <div
          className={`h-1.5 rounded-full ${progressBarColor} transition`}
          style={{ width: `${entry.progress}%` }}
        />
      </div>
      {entry.status === "duplicate" ? (
        <p className="flex items-center gap-2 text-amber-600 text-xs">
          <AlertTriangle className="size-3" />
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
          <AlertTriangle className="size-3" />
          {entry.error}
        </p>
      ) : null}
      {entry.warning ? (
        <p className="flex items-center gap-2 text-amber-600 text-xs">
          <AlertTriangle className="size-3" />
          {entry.warning}
        </p>
      ) : null}
    </div>
  );
}

function isFileAllowed(file: File) {
  return SUPPORTED_DOCUMENT_MIME_SET.has(file.type);
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function safeParseDocumentResponse(xhr: XMLHttpRequest): {
  body: DocumentMutationResponse | null;
  parseError?: unknown;
} {
  if (xhr.response && typeof xhr.response === "object") {
    return { body: xhr.response as DocumentMutationResponse };
  }

  const canReadResponseText = !xhr.responseType || xhr.responseType === "text";
  if (!canReadResponseText) {
    return {
      body: null,
      parseError: new Error(`Unsupported responseType: ${xhr.responseType}`),
    };
  }

  const text =
    typeof xhr.responseText === "string" ? xhr.responseText.trim() : "";
  if (!text || text === "undefined") {
    return { body: null };
  }

  try {
    return { body: JSON.parse(text) as DocumentMutationResponse };
  } catch (error) {
    return { body: null, parseError: error };
  }
}
