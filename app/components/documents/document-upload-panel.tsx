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

type DocumentUploadPanelProps = {
  onUploadComplete?: () => void;
};

export function DocumentUploadPanel({
  onUploadComplete,
}: DocumentUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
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

  const startUpload = useCallback(
    (file: File) => {
      const messages = tu?.messages;

      if (!isFileAllowed(file)) {
        const template =
          messages?.invalidTypeTemplate ??
          "{file} is not an accepted file type.";
        toast.error(template.replace("{file}", file.name));
        return;
      }
      if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
        const template =
          messages?.tooLargeTemplate ?? "{file} exceeds the {size}MB limit.";
        toast.error(
          template
            .replace("{file}", file.name)
            .replace("{size}", String(MAX_FILE_SIZE_MB)),
        );
        return;
      }

      const id = crypto.randomUUID();
      setUploads((prev) =>
        new Map(prev).set(id, {
          id,
          fileName: file.name,
          size: file.size,
          progress: 0,
          status: "uploading",
        }),
      );

      const xhr = new XMLHttpRequest();
      xhr.upload.addEventListener("progress", (event) => {
        if (!event.lengthComputable) return;
        const percent = Math.round((event.loaded / event.total) * 100);
        mutateUpload(id, (entry) => ({ ...entry, progress: percent }));
      });

      xhr.addEventListener("load", () => {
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
            const template =
              messages?.successTemplate ?? "{file} uploaded successfully.";
            toast.success(template.replace("{file}", file.name));
          }
          onUploadComplete?.();
          scheduleRemoval(id);
          return;
        }

        // Handle duplicate (409) specially
        if (xhr.status === 409) {
          const duplicateMessage = "This file was already uploaded.";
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

        const traceSuffix = response?.traceId
          ? ` (trace ${response.traceId})`
          : "";
        const fallbackUnexpected =
          messages?.unexpectedResponse ?? "Unexpected server response.";
        const fallbackFailed =
          messages?.uploadFailed ?? "Upload failed. Please try again.";
        const message =
          response?.message ||
          (parseError ? fallbackUnexpected : null) ||
          xhr.statusText ||
          fallbackFailed;
        const errorMessage = `${message}${traceSuffix}`;
        if (response?.traceId) {
          console.error("[documents.upload]", {
            traceId: response.traceId,
            fileName: file.name,
            status: xhr.status,
          });
        }
        // Fix race condition: use setUploads directly to handle case where entry doesn't exist yet
        setUploads((prev) => {
          const entry = prev.get(id);
          if (!entry) {
            // Entry doesn't exist yet (race condition) - create it with error state
            return new Map(prev).set(id, {
              id,
              fileName: file.name,
              size: file.size,
              progress: 100,
              status: "error",
              error: errorMessage,
            });
          }
          // Entry exists - update it
          return new Map(prev).set(id, {
            ...entry,
            status: "error",
            error: errorMessage,
          });
        });
        toast.error(`${file.name}: ${errorMessage}`);
        scheduleRemoval(id, 6000);
      });

      xhr.addEventListener("error", () => {
        mutateUpload(id, (entry) => ({
          ...entry,
          status: "error",
          error: messages?.unreachable ?? "Could not reach the server.",
        }));
        const fallbackFailed =
          messages?.uploadFailed ?? "Upload failed. Please try again.";
        toast.error(`${file.name}: ${fallbackFailed}`);
        scheduleRemoval(id, 6000);
      });

      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", file.name);
      formData.append("documentType", file.type);
      xhr.open("POST", "/api/documents");
      xhr.send(formData);
    },
    [mutateUpload, onUploadComplete, scheduleRemoval, tu?.messages],
  );

  const queueFiles = useCallback(
    (files: FileList | File[]) => {
      Array.from(files).forEach((file) => {
        startUpload(file);
      });
    },
    [startUpload],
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
          {tu?.dragDrop ?? "Drag and drop documents here, or "}{" "}
          <span className="font-semibold text-primary underline-offset-2 hover:underline">
            {tu?.browse ?? "browse files"}
          </span>
        </p>
        <p className="mt-2 text-muted-foreground text-xs">
          {(
            tu?.acceptsTemplate ??
            "Accepts PDF, JPEG, PNG · up to {size}MB each"
          ).replace("{size}", String(MAX_FILE_SIZE_MB))}
        </p>
      </button>

      <div className="grid gap-4 text-sm md:grid-cols-2">
        <div className="flex items-start gap-3 rounded-lg border border-border/50 bg-background p-3">
          <FileText className="mt-1 size-5 text-primary" />
          <div>
            <p className="font-semibold">
              {tu?.features?.triage.title ?? "Smart triage"}
            </p>
            <p className="text-muted-foreground">
              {tu?.features?.triage.description ??
                "Documents are queued for AI extraction immediately after upload."}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-lg border border-border/50 bg-background p-3">
          <ShieldCheck className="mt-1 size-5 text-emerald-500" />
          <div>
            <p className="font-semibold">
              {tu?.features?.storage.title ?? "Secure storage"}
            </p>
            <p className="text-muted-foreground">
              {tu?.features?.storage.description ??
                "Files are encrypted at rest and never leave your Cloudflare region."}
            </p>
          </div>
        </div>
      </div>

      {uploadList.length > 0 ? (
        <div className="space-y-2 rounded-lg border border-border/60 bg-background p-3">
          {uploadList.map((entry) => (
            <UploadRow key={entry.id} entry={entry} />
          ))}
        </div>
      ) : null}
    </section>
  );
}

function UploadRow({ entry }: { entry: UploadEntry }) {
  const statusIcon = {
    uploading: <Loader2 className="size-4 animate-spin text-primary" />,
    pending: <Loader2 className="size-4 animate-spin text-primary" />,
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
          className={`h-1.5 rounded-full ${progressBarColor} transition-all`}
          style={{ width: `${entry.progress}%` }}
        />
      </div>
      {entry.status === "duplicate" ? (
        <p className="flex items-center gap-2 text-amber-600 text-xs">
          <AlertTriangle className="size-3" />
          Already uploaded.{" "}
          {entry.existingDocumentId ? (
            <a
              href={`/dashboard/documents/${entry.existingDocumentId}`}
              className="underline hover:no-underline"
            >
              View document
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
