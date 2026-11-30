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
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import type { DocumentUploadPanelProps } from "~/components/documents/document-upload-panel.types";
import {
  SUPPORTED_DOCUMENT_MIME_SET,
  SUPPORTED_DOCUMENT_MIME_TYPES,
} from "~/lib/documents/ingest-strategy";
import { toDocumentUploadReceipt } from "~/lib/documents/upload-receipt";
import { useTranslations } from "~/lib/i18n/context";
import { createLogger } from "~/lib/observability/logger";
import { safeErrorDescriptor } from "~/lib/observability/redaction";
import type { DocumentMutationResponse } from "~/types/documents";
import { getAdaptiveUploadConcurrency } from "./upload-concurrency";

const logger = /* @__PURE__ */ createLogger("documents.document-upload-panel");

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
const MAX_RECOVERY_PAGES = 15;
const RECOVERY_PAGE_MIME_TYPES = ["image/jpeg", "image/png"] as const;
const HEIC_MIME_TYPES = new Set(["image/heic", "image/heif"]);
const HEIC_FILE_PATTERN = /\.(?:heic|heif)$/iu;
const HEIC_ACCEPT_VALUES = ["image/heic", "image/heif", ".heic", ".heif"];
const HEIC_NORMALIZATION_LABEL = "HEIC/HEIF → JPEG";
const DOCUMENT_ACCEPT_ATTR = [
  ...SUPPORTED_DOCUMENT_MIME_TYPES,
  ...HEIC_ACCEPT_VALUES,
].join(",");
const RECOVERY_PAGE_ACCEPT_ATTR = [
  ...RECOVERY_PAGE_MIME_TYPES,
  ...HEIC_ACCEPT_VALUES,
].join(",");

function createUploadIdentifier() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `upload-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

type QueuedUpload = {
  id: string;
  file: File;
};

type RetryPayload =
  | {
      kind: "document";
      sourceFile: File;
      uploadFile?: File;
      displayName: string;
    }
  | {
      kind: "recovered-report";
      pages: File[];
    };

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

function ScopedDocumentUploadPanel({
  onUploadComplete,
  onPaymentRequired,
  documentsBasePath = "/dashboard/documents",
  targetPatientId,
  showDetailLinks = true,
  uploadEndpoint = "/api/documents",
  recoveredReportEndpoint,
  getAdditionalFormFields,
  disabled = false,
  disabledMessage,
  showFeatures = true,
  singleSubmission = false,
  maxFileSizeMb = MAX_FILE_SIZE_MB,
}: DocumentUploadPanelProps) {
  const fileInputId = useId();
  const queuedUploadsRef = useRef<QueuedUpload[]>([]);
  const activeUploadCountRef = useRef(0);
  const activeRequestsRef = useRef(new Map<string, XMLHttpRequest>());
  const retryPayloadsRef = useRef(new Map<string, RetryPayload>());
  const cancelledUploadIdsRef = useRef(new Set<string>());
  const normalizingUploadIdsRef = useRef(new Set<string>());
  const heicNormalizationQueueRef = useRef(Promise.resolve());
  const uploadConcurrencyRef = useRef(getAdaptiveUploadConcurrency());
  const processQueuedUploadsRef = useRef<() => void>(() => undefined);
  const uploadRecoveredReportRef = useRef<
    (pages: File[], existingId?: string) => void
  >(() => undefined);
  const [uploads, setUploads] = useState<Map<string, UploadEntry>>(new Map());
  const [isDragging, setIsDragging] = useState(false);
  const [mode, setMode] = useState<"single" | "multipage">("single");
  const [recoveryPages, setRecoveryPages] = useState<File[]>([]);
  const tu = useTranslations().dashboard.documents.upload;
  const recoveredEndpoint =
    recoveredReportEndpoint ?? "/api/documents/recovered-reports";

  const uploadList = useMemo(() => Array.from(uploads.values()), [uploads]);
  useEffect(
    () => () => {
      // Unsent files belong to this workspace. Accepted requests keep their receipts.
      queuedUploadsRef.current = [];
      for (const id of normalizingUploadIdsRef.current) {
        cancelledUploadIdsRef.current.add(id);
      }
      processQueuedUploadsRef.current = () => undefined;
    },
    [],
  );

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
      retryPayloadsRef.current.delete(id);
      activeRequestsRef.current.delete(id);
      cancelledUploadIdsRef.current.delete(id);
      setUploads((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Map(prev);
        next.delete(id);
        return next;
      });
    }, delay);
  }, []);

  const enqueueUpload = useCallback(
    (
      file: File,
      options?: {
        id?: string;
        sourceFile?: File;
        displayName?: string;
      },
    ): QueuedUpload | null => {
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
      if (file.size > maxFileSizeMb * 1024 * 1024) {
        toast.error(
          messages.tooLargeTemplate
            .replace("{file}", file.name)
            .replace("{size}", String(maxFileSizeMb)),
        );
        return null;
      }

      const id = options?.id ?? createUploadIdentifier();
      const displayName = options?.displayName ?? file.name;
      cancelledUploadIdsRef.current.delete(id);
      retryPayloadsRef.current.set(id, {
        kind: "document",
        sourceFile: options?.sourceFile ?? file,
        uploadFile: file,
        displayName,
      });
      setUploads((prev) =>
        new Map(prev).set(id, {
          id,
          fileName: displayName,
          size: file.size,
          progress: 0,
          status: "pending",
        }),
      );

      return { id, file };
    },
    [disabled, disabledMessage, maxFileSizeMb, tu.messages],
  );

  const startUpload = useCallback(
    ({ id, file }: QueuedUpload) => {
      const messages = tu.messages;
      const retryPayload = retryPayloadsRef.current.get(id);
      const displayName =
        retryPayload?.kind === "document"
          ? retryPayload.displayName
          : file.name;
      let finished = false;
      const finishUpload = () => {
        if (finished) return;
        finished = true;
        activeRequestsRef.current.delete(id);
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
            logger.warn("Upload response parse failed", {
              failure: safeErrorDescriptor(parseError),
            });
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
            onUploadComplete?.(toDocumentUploadReceipt(file.name, response));
            scheduleRemoval(id);
            return;
          }

          // Handle duplicate (409) specially
          if (xhr.status === 409) {
            const duplicateMessage = messages.duplicate.alreadyUploadedToast;
            setUploads((prev) => {
              const newEntry: UploadEntry = {
                id,
                fileName: displayName,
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
                fileName: displayName,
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
            logger.error("[documents.upload]", {
              traceId: response.traceId,
              status: xhr.status,
            });
          }
          setUploads((prev) => {
            const entry = prev.get(id);
            if (!entry) {
              return new Map(prev).set(id, {
                id,
                fileName: displayName,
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
        } finally {
          finishUpload();
        }
      });

      xhr.addEventListener("abort", () => {
        try {
          const wasCancelled = cancelledUploadIdsRef.current.delete(id);
          if (!wasCancelled) {
            mutateUpload(id, (entry) => ({
              ...entry,
              status: "error",
              error: messages.unreachable,
            }));
            toast.error(`${file.name}: ${messages.uploadFailed}`);
          }
        } finally {
          finishUpload();
        }
      });

      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", file.name);
      formData.append("documentType", file.type || "");
      formData.append("idempotencyKey", id);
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
        activeRequestsRef.current.set(id, xhr);
        xhr.open("POST", uploadEndpoint);
        xhr.send(formData);
      } catch (error) {
        logger.warn("Upload request failed to start", {
          failure: safeErrorDescriptor(error),
        });
        mutateUpload(id, (entry) => ({
          ...entry,
          status: "error",
          error: messages.unreachable,
        }));
        toast.error(`${file.name}: ${messages.uploadFailed}`);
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
      activeUploadCountRef.current < uploadConcurrencyRef.current &&
      queuedUploadsRef.current.length > 0
    ) {
      const upload = queuedUploadsRef.current.shift();
      if (!upload) return;
      activeUploadCountRef.current += 1;
      startUpload(upload);
    }
  }, [startUpload]);

  processQueuedUploadsRef.current = processQueuedUploads;

  const queueHeicFile = useCallback(
    (file: File, existingId?: string) => {
      const messages = tu.messages;
      if (disabled) {
        if (disabledMessage) {
          toast.error(disabledMessage);
        }
        return;
      }
      if (file.size > maxFileSizeMb * 1024 * 1024) {
        toast.error(
          messages.tooLargeTemplate
            .replace("{file}", file.name)
            .replace("{size}", String(maxFileSizeMb)),
        );
        return;
      }

      const id = existingId ?? createUploadIdentifier();
      cancelledUploadIdsRef.current.delete(id);
      retryPayloadsRef.current.set(id, {
        kind: "document",
        sourceFile: file,
        displayName: file.name,
      });
      setUploads((prev) =>
        new Map(prev).set(id, {
          id,
          fileName: file.name,
          size: file.size,
          progress: 0,
          status: "pending",
        }),
      );

      normalizingUploadIdsRef.current.add(id);
      heicNormalizationQueueRef.current = heicNormalizationQueueRef.current
        .catch(() => undefined)
        .then(async () => {
          try {
            const normalizedFile = await normalizeHeicToJpeg(file);
            normalizingUploadIdsRef.current.delete(id);
            if (cancelledUploadIdsRef.current.delete(id)) return;

            const displayName = `${file.name} → ${normalizedFile.name}`;
            retryPayloadsRef.current.set(id, {
              kind: "document",
              sourceFile: file,
              uploadFile: normalizedFile,
              displayName,
            });
            setUploads((prev) => {
              const entry = prev.get(id);
              if (!entry) return prev;
              const next = new Map(prev);
              next.set(id, {
                ...entry,
                fileName: displayName,
                size: normalizedFile.size,
              });
              return next;
            });
            queuedUploadsRef.current.push({ id, file: normalizedFile });
            processQueuedUploadsRef.current();
          } catch (error) {
            normalizingUploadIdsRef.current.delete(id);
            if (cancelledUploadIdsRef.current.delete(id)) return;
            logger.warn("HEIC/HEIF normalization failed", {
              failure: safeErrorDescriptor(error),
            });
            const errorMessage = `${HEIC_NORMALIZATION_LABEL}. ${messages.signatureNotRecognised}`;
            mutateUpload(id, (entry) => ({
              ...entry,
              status: "error",
              error: errorMessage,
            }));
            toast.error(`${file.name}: ${errorMessage}`);
          }
        });
    },
    [disabled, disabledMessage, maxFileSizeMb, mutateUpload, tu.messages],
  );

  const queueFiles = useCallback(
    (files: FileList | File[]) => {
      const selectedFiles = singleSubmission
        ? Array.from(files).slice(0, 1)
        : Array.from(files);
      const queuedUploads = selectedFiles.flatMap((file) => {
        if (isHeicFile(file)) {
          queueHeicFile(file);
          return [];
        }
        const upload = enqueueUpload(file);
        return upload ? [upload] : [];
      });
      if (queuedUploads.length === 0) return;
      queuedUploadsRef.current.push(...queuedUploads);
      processQueuedUploads();
    },
    [enqueueUpload, processQueuedUploads, queueHeicFile, singleSubmission],
  );

  const appendRecoveryPages = useCallback(
    async (files: FileList | File[]) => {
      const messages = tu.messages;
      const recovered = tu.recoveredReport;

      if (disabled) {
        if (disabledMessage) {
          toast.error(disabledMessage);
        }
        return;
      }

      const acceptedPages: File[] = [];
      for (const file of Array.from(files)) {
        if (!isRecoveryPageSelectionAllowed(file)) {
          toast.error(
            messages.invalidTypeTemplate.replace("{file}", file.name),
          );
          continue;
        }
        if (file.size > maxFileSizeMb * 1024 * 1024) {
          toast.error(
            messages.tooLargeTemplate
              .replace("{file}", file.name)
              .replace("{size}", String(maxFileSizeMb)),
          );
          continue;
        }
        if (isHeicFile(file)) {
          try {
            acceptedPages.push(await normalizeHeicToJpeg(file));
          } catch (error) {
            logger.warn("Recovered page HEIC/HEIF normalization failed", {
              failure: safeErrorDescriptor(error),
            });
            toast.error(
              `${file.name}: ${HEIC_NORMALIZATION_LABEL}. ${messages.signatureNotRecognised}`,
            );
          }
        } else {
          acceptedPages.push(file);
        }
      }

      if (acceptedPages.length === 0) return;

      const availableSlots = MAX_RECOVERY_PAGES - recoveryPages.length;
      if (availableSlots <= 0) {
        toast.error(recovered.maxPagesMessage);
        return;
      }
      if (acceptedPages.length > availableSlots) {
        toast.error(recovered.maxPagesMessage);
      }
      setRecoveryPages((prev) => [
        ...prev,
        ...acceptedPages.slice(0, availableSlots),
      ]);
    },
    [disabled, disabledMessage, maxFileSizeMb, recoveryPages.length, tu],
  );

  const removeRecoveryPage = useCallback((index: number) => {
    setRecoveryPages((prev) => prev.filter((_, current) => current !== index));
  }, []);

  const moveRecoveryPage = useCallback((index: number, direction: -1 | 1) => {
    setRecoveryPages((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [page] = next.splice(index, 1);
      if (!page) return prev;
      next.splice(targetIndex, 0, page);
      return next;
    });
  }, []);

  const uploadRecoveredReport = useCallback(
    (pages: File[], existingId?: string) => {
      const messages = tu.messages;
      const recovered = tu.recoveredReport;

      if (disabled) {
        if (disabledMessage) {
          toast.error(disabledMessage);
        }
        return;
      }
      if (pages.length < 2) {
        toast.error(recovered.minPagesMessage);
        return;
      }

      const id = existingId ?? createUploadIdentifier();
      const title = titleFromFileName(pages[0]?.name ?? recovered.title);
      const totalSize = pages.reduce((sum, file) => sum + file.size, 0);
      if (totalSize > maxFileSizeMb * 1024 * 1024) {
        toast.error(
          messages.tooLargeTemplate
            .replace("{file}", title)
            .replace("{size}", String(maxFileSizeMb)),
        );
        return;
      }

      cancelledUploadIdsRef.current.delete(id);
      retryPayloadsRef.current.set(id, {
        kind: "recovered-report",
        pages: [...pages],
      });
      setUploads((prev) =>
        new Map(prev).set(id, {
          id,
          fileName: title,
          size: totalSize,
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
        activeRequestsRef.current.delete(id);
        const { body: response, parseError } = safeParseDocumentResponse(xhr);

        if (!response && parseError) {
          logger.warn("Recovered report response parse failed", {
            failure: safeErrorDescriptor(parseError),
          });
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
            toast.warning(`${title}: ${response.warnings[0]}`);
          } else {
            toast.success(recovered.successTemplate.replace("{file}", title));
          }
          setRecoveryPages([]);
          onUploadComplete?.(toDocumentUploadReceipt(title, response));
          scheduleRemoval(id);
          return;
        }

        if (xhr.status === 402) {
          const paymentMessage =
            response?.message || messages.paymentRequiredToast;
          mutateUpload(id, (entry) => ({
            ...entry,
            status: "error",
            progress: 100,
            error: paymentMessage,
          }));
          toast.error(`${title}: ${paymentMessage}`);
          onPaymentRequired?.();
          return;
        }

        const traceSuffix = response?.traceId
          ? ` (trace ${response.traceId})`
          : "";
        const message =
          response?.message ||
          (parseError ? messages.unexpectedResponse : null) ||
          xhr.statusText ||
          messages.uploadFailed;
        const errorMessage = `${message}${traceSuffix}`;
        if (response?.traceId) {
          logger.error("[documents.recovered-report-upload]", {
            traceId: response.traceId,
            status: xhr.status,
          });
        }
        mutateUpload(id, (entry) => ({
          ...entry,
          status: "error",
          progress: 100,
          error: errorMessage,
        }));
        toast.error(`${title}: ${errorMessage}`);
      });

      xhr.addEventListener("error", () => {
        activeRequestsRef.current.delete(id);
        mutateUpload(id, (entry) => ({
          ...entry,
          status: "error",
          error: messages.unreachable,
        }));
        toast.error(`${title}: ${messages.uploadFailed}`);
      });

      xhr.addEventListener("abort", () => {
        activeRequestsRef.current.delete(id);
        const wasCancelled = cancelledUploadIdsRef.current.delete(id);
        if (wasCancelled) return;
        mutateUpload(id, (entry) => ({
          ...entry,
          status: "error",
          error: messages.unreachable,
        }));
        toast.error(`${title}: ${messages.uploadFailed}`);
      });

      const formData = new FormData();
      for (const page of pages) {
        formData.append("pages", page);
      }
      formData.append("title", title);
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
        activeRequestsRef.current.set(id, xhr);
        xhr.open("POST", recoveredEndpoint);
        xhr.send(formData);
      } catch (error) {
        activeRequestsRef.current.delete(id);
        logger.warn("Recovered report request failed to start", {
          failure: safeErrorDescriptor(error),
        });
        mutateUpload(id, (entry) => ({
          ...entry,
          status: "error",
          error: messages.unreachable,
        }));
        toast.error(`${title}: ${messages.uploadFailed}`);
      }
    },
    [
      disabled,
      disabledMessage,
      getAdditionalFormFields,
      maxFileSizeMb,
      mutateUpload,
      onPaymentRequired,
      onUploadComplete,
      recoveredEndpoint,
      scheduleRemoval,
      targetPatientId,
      tu,
    ],
  );

  uploadRecoveredReportRef.current = uploadRecoveredReport;

  const startRecoveredReportUpload = useCallback(() => {
    uploadRecoveredReport(recoveryPages);
  }, [recoveryPages, uploadRecoveredReport]);

  const retryUpload = useCallback(
    (id: string) => {
      const payload = retryPayloadsRef.current.get(id);
      if (!payload) return;

      cancelledUploadIdsRef.current.delete(id);
      if (payload.kind === "recovered-report") {
        uploadRecoveredReportRef.current(payload.pages, id);
        return;
      }

      mutateUpload(id, (entry) => ({
        ...entry,
        status: "pending",
        progress: 0,
        error: undefined,
        warning: undefined,
      }));
      if (!payload.uploadFile) {
        queueHeicFile(payload.sourceFile, id);
        return;
      }

      queuedUploadsRef.current = queuedUploadsRef.current.filter(
        (upload) => upload.id !== id,
      );
      queuedUploadsRef.current.push({ id, file: payload.uploadFile });
      processQueuedUploadsRef.current();
    },
    [mutateUpload, queueHeicFile],
  );

  const cancelUpload = useCallback((id: string) => {
    cancelledUploadIdsRef.current.add(id);
    queuedUploadsRef.current = queuedUploadsRef.current.filter(
      (upload) => upload.id !== id,
    );
    retryPayloadsRef.current.delete(id);
    setUploads((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Map(prev);
      next.delete(id);
      return next;
    });

    const request = activeRequestsRef.current.get(id);
    if (request) {
      request.abort();
    } else if (!normalizingUploadIdsRef.current.has(id)) {
      cancelledUploadIdsRef.current.delete(id);
    }
    processQueuedUploadsRef.current();
  }, []);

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
      if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
        if (mode === "multipage") {
          void appendRecoveryPages(event.dataTransfer.files);
        } else {
          queueFiles(event.dataTransfer.files);
        }
      }
    },
    [appendRecoveryPages, mode, queueFiles],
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
          disabled={disabled}
          className="peer sr-only"
          onChange={handleFileSelect}
        />
        <label
          htmlFor={fileInputId}
          aria-disabled={disabled || undefined}
          className={`group block w-full rounded-lg border-2 border-dashed p-6 text-center transition peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-ring/50 peer-focus-visible:ring-offset-2 ${
            disabled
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
              disabled={recoveryPages.length < 2}
              onClick={startRecoveredReportUpload}
            >
              {tu.recoveredReport.upload}
            </button>
          </div>
          {recoveryPages.length < 2 ? (
            <p className="text-muted-foreground text-sm">
              {tu.recoveredReport.minPagesMessage}
            </p>
          ) : null}
          {recoveryPages.length > 0 ? (
            <ol className="grid gap-2">
              {recoveryPages.map((file, index) => (
                <li
                  key={`${file.name}-${file.size}-${file.lastModified}`}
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
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={tu.recoveredReport.moveEarlier}
                      className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                      disabled={index === 0}
                      onClick={() => moveRecoveryPage(index, -1)}
                    >
                      <ArrowUp aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={tu.recoveredReport.moveLater}
                      className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                      disabled={index === recoveryPages.length - 1}
                      onClick={() => moveRecoveryPage(index, 1)}
                    >
                      <ArrowDown aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={tu.recoveredReport.removePage}
                      className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition hover:bg-muted hover:text-destructive"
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
              onRetry={() => retryUpload(entry.id)}
              onCancel={() => cancelUpload(entry.id)}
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
  onRetry,
  onCancel,
}: {
  entry: UploadEntry;
  documentsBasePath: string;
  showDetailLinks: boolean;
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
  const isInProgress =
    entry.status === "pending" || entry.status === "uploading";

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
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground text-sm transition hover:bg-primary/90"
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

function isFileAllowed(file: File) {
  return SUPPORTED_DOCUMENT_MIME_SET.has(file.type);
}

function isHeicFile(file: File) {
  return (
    HEIC_MIME_TYPES.has(file.type.toLowerCase()) ||
    HEIC_FILE_PATTERN.test(file.name)
  );
}

function isRecoveryPageSelectionAllowed(file: File) {
  return (
    RECOVERY_PAGE_MIME_TYPES.some((mimeType) => mimeType === file.type) ||
    isHeicFile(file)
  );
}

async function normalizeHeicToJpeg(file: File): Promise<File> {
  const decoded = await decodeLocalImage(file);
  try {
    if (decoded.width <= 0 || decoded.height <= 0) {
      throw new Error("Decoded image has invalid dimensions");
    }
    const canvas = document.createElement("canvas");
    canvas.width = decoded.width;
    canvas.height = decoded.height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D context is unavailable");
    }
    context.drawImage(decoded.source, 0, 0);
    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Browser could not encode JPEG"));
          }
        },
        "image/jpeg",
        0.92,
      );
    });
    return new File([jpegBlob], normalizedJpegFileName(file.name), {
      type: "image/jpeg",
      lastModified: file.lastModified,
    });
  } finally {
    decoded.cleanup();
  }
}

async function decodeLocalImage(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  let bitmapError: unknown;
  if (typeof globalThis.createImageBitmap === "function") {
    try {
      const bitmap = await globalThis.createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch (error) {
      bitmapError = error;
    }
  }

  if (typeof URL.createObjectURL !== "function") {
    if (bitmapError instanceof Error) {
      throw bitmapError;
    }
    throw new Error("This browser cannot decode HEIC/HEIF images");
  }
  const objectUrl = URL.createObjectURL(file);
  return await new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () =>
      resolve({
        source: image,
        width: image.naturalWidth,
        height: image.naturalHeight,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("This browser cannot decode HEIC/HEIF images"));
    };
    image.src = objectUrl;
  });
}

function normalizedJpegFileName(fileName: string) {
  const baseName = fileName.replace(HEIC_FILE_PATTERN, "").trim();
  return `${baseName || "document"}.jpg`;
}

function titleFromFileName(fileName: string) {
  return fileName.replace(/\.[^.]+$/u, "").trim() || fileName;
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
