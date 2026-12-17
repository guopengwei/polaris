import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  SUPPORTED_DOCUMENT_MIME_SET,
  SUPPORTED_DOCUMENT_MIME_TYPES,
} from "~/lib/documents/ingest-strategy";
import { toDocumentUploadReceipt } from "~/lib/documents/upload-receipt";
import { useTranslations } from "~/lib/i18n/context";
import { createLogger } from "~/lib/observability/logger";
import { safeErrorDescriptor } from "~/lib/observability/redaction";
import type {
  DocumentUploadPanelProps,
  UploadEntry,
} from "./document-upload-panel.types";
import { getAdaptiveUploadConcurrency } from "./upload-concurrency";
import { createUploadRequest } from "./upload-transport";

const logger = /* @__PURE__ */ createLogger("documents.document-upload-panel");
export const MAX_FILE_SIZE_MB = 50;
const MAX_RECOVERY_PAGES = 15;
const RECOVERY_PAGE_MIME_TYPES = ["image/jpeg", "image/png"] as const;
const HEIC_MIME_TYPES = new Set(["image/heic", "image/heif"]);
const HEIC_FILE_PATTERN = /\.(?:heic|heif)$/iu;
const HEIC_ACCEPT_VALUES = ["image/heic", "image/heif", ".heic", ".heif"];
export const HEIC_NORMALIZATION_LABEL = "HEIC/HEIF → JPEG";
export const DOCUMENT_ACCEPT_ATTR = [
  ...SUPPORTED_DOCUMENT_MIME_TYPES,
  ...HEIC_ACCEPT_VALUES,
].join(",");
export const RECOVERY_PAGE_ACCEPT_ATTR = [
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

type QueuedUpload =
  | { id: string; file: File }
  | { id: string; pages: File[]; title: string };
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

type DraftPage = {
  id: string;
  file: File;
  status: "preparing" | "ready" | "failed";
  error?: string;
};

function matchesDraft(draft: DraftPage[], files: File[]) {
  return (
    draft.length === files.length &&
    draft.every((page, i) => page.status === "ready" && page.file === files[i])
  );
}

export function useDocumentUploadSession({
  onUploadComplete,
  onPaymentRequired,
  targetPatientId,
  uploadEndpoint = "/api/documents",
  recoveredReportEndpoint,
  getAdditionalFormFields,
  disabled = false,
  disabledMessage,
  singleSubmission = false,
  maxFileSizeMb = MAX_FILE_SIZE_MB,
}: DocumentUploadPanelProps) {
  const mounted = useRef(true);
  const queuedUploadsRef = useRef<QueuedUpload[]>([]);
  const removalTimers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const activeRequestsRef = useRef(
    new Map<string, ReturnType<typeof createUploadRequest>>(),
  );
  const retryPayloadsRef = useRef(new Map<string, RetryPayload>());
  const cancelledUploadIdsRef = useRef(new Set<string>());
  const normalizingUploadIdsRef = useRef(new Set<string>());
  const pendingPreparation = useRef<Promise<void> | null>(null);
  const prepareInSelectionOrder = useCallback(
    (prepare: () => Promise<void>) => {
      const previous = pendingPreparation.current;
      const work = previous ? previous.then(prepare, prepare) : prepare();
      pendingPreparation.current = work;
      const release = () => {
        if (pendingPreparation.current === work)
          pendingPreparation.current = null;
      };
      void work.then(release, release);
      return work;
    },
    [],
  );
  const uploadConcurrencyRef = useRef(getAdaptiveUploadConcurrency());
  const processQueuedUploadsRef = useRef<() => void>(() => undefined);
  const [uploads, setUploads] = useState<Map<string, UploadEntry>>(new Map());
  // Reserve slots synchronously, before decoder promises or another input
  // event can run. Submit must see the exact version rendered for review.
  const [draft, setDraft] = useState<DraftPage[]>([]);
  const draftRef = useRef(draft);
  const replaceDraft = useCallback((next: DraftPage[]) => {
    draftRef.current = next;
    setDraft(next);
  }, []);
  const recoveryPages = draft
    .filter((page) => page.status === "ready")
    .map((page) => page.file);
  const recoveryBlocked = recoveryPages.length !== draft.length;
  const tu = useTranslations().dashboard.documents.upload;
  const recoveredEndpoint =
    recoveredReportEndpoint ?? "/api/documents/recovered-reports";

  const uploadList = useMemo(() => Array.from(uploads.values()), [uploads]);
  // Check synchronously: a second click or drop can arrive before React
  // renders the pending row and disables the relevant controls.
  const isSubmissionBusy = useCallback(
    (kind: RetryPayload["kind"]) => {
      if (singleSubmission) {
        return (
          (kind === "document" &&
            draftRef.current.some((page) => page.status !== "ready")) ||
          activeRequestsRef.current.size > 0 ||
          queuedUploadsRef.current.length > 0 ||
          Array.from(normalizingUploadIdsRef.current).some(
            (id) => !cancelledUploadIdsRef.current.has(id),
          )
        );
      }
      return (
        kind === "recovered-report" &&
        (queuedUploadsRef.current.some((upload) => "pages" in upload) ||
          Array.from(activeRequestsRef.current.keys()).some(
            (id) =>
              retryPayloadsRef.current.get(id)?.kind === "recovered-report",
          ))
      );
    },
    [singleSubmission],
  );
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // Unsent files belong to this workspace. Accepted requests keep their receipts.
      queuedUploadsRef.current = [];
      for (const timer of removalTimers.current) clearTimeout(timer);
      removalTimers.current.clear();
      for (const id of normalizingUploadIdsRef.current) {
        cancelledUploadIdsRef.current.add(id);
      }
    };
  }, []);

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
    if (!mounted.current) return;
    const timer = setTimeout(() => {
      removalTimers.current.delete(timer);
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
    removalTimers.current.add(timer);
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
    (upload: QueuedUpload) => {
      const { id } = upload;
      const { messages, recoveredReport } = tu;
      const recovered = "pages" in upload;
      const name = recovered ? upload.title : upload.file.name;
      const form = new FormData();
      if (recovered) {
        for (const page of upload.pages) form.append("pages", page);
        form.append("title", name);
      } else {
        form.append("file", upload.file);
        form.append("title", name);
        form.append("documentType", upload.file.type || "");
        form.append("idempotencyKey", id);
      }
      if (targetPatientId) form.append("patientId", targetPatientId);
      for (const [key, value] of Object.entries(
        getAdditionalFormFields?.() ?? {},
      ))
        form.append(key, value);
      mutateUpload(id, (entry) => ({ ...entry, status: "uploading" }));
      const request = createUploadRequest({
        onProgress(progress) {
          if (!mounted.current) return;
          mutateUpload(id, (entry) => ({ ...entry, progress }));
        },
        onResponse({ body, parseError, status, statusText }) {
          if (parseError)
            logger.warn("Upload response parse failed", {
              failure: safeErrorDescriptor(parseError),
            });
          if (status >= 200 && status < 300 && body?.status === "success") {
            if (mounted.current) {
              const warning = body.warnings?.at(0);
              mutateUpload(id, (entry) => ({
                ...entry,
                status: "success",
                progress: 100,
                warning,
              }));
              if (warning) toast.warning(`${name}: ${warning}`);
              else
                toast.success(
                  (recovered
                    ? recoveredReport.successTemplate
                    : messages.successTemplate
                  ).replace("{file}", name),
                );
              if (recovered) {
                // A retry sends the original snapshot, not a newer draft.
                if (matchesDraft(draftRef.current, upload.pages))
                  replaceDraft([]);
              }
              scheduleRemoval(id);
            }
            onUploadComplete?.(toDocumentUploadReceipt(name, body));
            return;
          }
          if (!mounted.current) return;
          if (!recovered && status === 409) {
            mutateUpload(id, (entry) => ({
              ...entry,
              status: "duplicate",
              progress: 100,
              existingDocumentId: body?.existingDocumentId,
            }));
            toast.warning(
              `${name}: ${messages.duplicate.alreadyUploadedToast}`,
            );
            scheduleRemoval(id, 3000);
            return;
          }
          if (status === 402) {
            const error = body?.message || messages.paymentRequiredToast;
            mutateUpload(id, (entry) => ({
              ...entry,
              status: "error",
              progress: 100,
              error,
            }));
            toast.error(`${name}: ${error}`);
            onPaymentRequired?.();
            return;
          }
          const detail =
            body?.message ||
            (parseError ? messages.unexpectedResponse : statusText) ||
            messages.uploadFailed;
          const error = body?.traceId
            ? `${detail} (trace ${body.traceId})`
            : detail;
          if (body?.traceId)
            logger.error(
              recovered
                ? "[documents.recovered-report-upload]"
                : "[documents.upload]",
              { traceId: body.traceId, status },
            );
          mutateUpload(id, (entry) => ({
            ...entry,
            status: "error",
            progress: recovered ? 100 : entry.progress,
            error,
          }));
          toast.error(`${name}: ${error}`);
        },
        onFailure(reason) {
          if (cancelledUploadIdsRef.current.delete(id) || !mounted.current)
            return;
          if (reason)
            logger.warn("Upload request failed to start", {
              failure: safeErrorDescriptor(reason),
            });
          mutateUpload(id, (entry) => ({
            ...entry,
            status: "error",
            error: messages.unreachable,
          }));
          toast.error(`${name}: ${messages.uploadFailed}`);
        },
        onSettled() {
          activeRequestsRef.current.delete(id);
          processQueuedUploadsRef.current();
        },
      });
      activeRequestsRef.current.set(id, request);
      request.send(recovered ? recoveredEndpoint : uploadEndpoint, form);
    },
    [
      getAdditionalFormFields,
      mutateUpload,
      onPaymentRequired,
      onUploadComplete,
      recoveredEndpoint,
      replaceDraft,
      scheduleRemoval,
      targetPatientId,
      tu,
      uploadEndpoint,
    ],
  );
  const processQueuedUploads = useCallback(() => {
    while (
      mounted.current &&
      !disabled &&
      activeRequestsRef.current.size < uploadConcurrencyRef.current &&
      queuedUploadsRef.current.length > 0
    ) {
      const upload = queuedUploadsRef.current.shift();
      if (!upload) return;
      startUpload(upload);
    }
  }, [disabled, startUpload]);

  processQueuedUploadsRef.current = processQueuedUploads;
  useEffect(() => {
    if (!disabled) processQueuedUploadsRef.current();
  }, [disabled]);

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
      void prepareInSelectionOrder(async () => {
        if (cancelledUploadIdsRef.current.delete(id)) {
          normalizingUploadIdsRef.current.delete(id);
          return;
        }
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
    [
      disabled,
      disabledMessage,
      maxFileSizeMb,
      mutateUpload,
      prepareInSelectionOrder,
      tu.messages,
    ],
  );

  const queueFiles = useCallback(
    (files: FileList | File[]) => {
      if (isSubmissionBusy("document")) return;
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
    [
      enqueueUpload,
      isSubmissionBusy,
      processQueuedUploads,
      queueHeicFile,
      singleSubmission,
    ],
  );

  const appendRecoveryPages = useCallback(
    (files: FileList | File[]) => {
      if (
        disabled ||
        isSubmissionBusy("recovered-report") ||
        !mounted.current
      ) {
        if (disabled && disabledMessage) toast.error(disabledMessage);
        return Promise.resolve();
      }
      const { messages, recoveredReport } = tu;
      const slots = Math.max(0, MAX_RECOVERY_PAGES - draftRef.current.length);
      const selection: DraftPage[] = Array.from(files)
        .slice(0, slots)
        .map((file) => ({
          id: createUploadIdentifier(),
          file,
          status: "preparing",
        }));
      // Do not let an overflow upload a silently truncated report either.
      if (files.length > slots) {
        const error = recoveredReport.maxPagesMessage;
        toast.error(error);
        const overflow = files[slots];
        if (overflow && draftRef.current.length <= MAX_RECOVERY_PAGES)
          selection.push({
            id: createUploadIdentifier(),
            file: overflow,
            status: "failed",
            error,
          });
      }
      replaceDraft([...draftRef.current, ...selection]);
      return prepareInSelectionOrder(async () => {
        for (const page of selection) {
          if (!mounted.current) return;
          if (page.status === "failed" || !draftRef.current.includes(page))
            continue;
          let { file } = page;
          let error: string | undefined;
          if (!isRecoveryPageSelectionAllowed(file)) {
            error = messages.invalidTypeTemplate.replace("{file}", file.name);
          } else if (file.size > maxFileSizeMb * 1024 * 1024) {
            error = messages.tooLargeTemplate
              .replace("{file}", file.name)
              .replace("{size}", String(maxFileSizeMb));
          } else if (isHeicFile(file)) {
            try {
              file = await normalizeHeicToJpeg(file);
            } catch (cause) {
              if (!mounted.current || !draftRef.current.includes(page))
                continue;
              logger.warn("Recovered page HEIC/HEIF normalization failed", {
                failure: safeErrorDescriptor(cause),
              });
              error = `${file.name}: ${HEIC_NORMALIZATION_LABEL}. ${messages.signatureNotRecognised}`;
            }
          }
          if (!mounted.current || !draftRef.current.includes(page)) continue;
          if (error) toast.error(error);
          replaceDraft(
            draftRef.current.map((item) =>
              item === page
                ? { ...item, file, status: error ? "failed" : "ready", error }
                : item,
            ),
          );
        }
      });
    },
    [
      disabled,
      disabledMessage,
      isSubmissionBusy,
      maxFileSizeMb,
      prepareInSelectionOrder,
      replaceDraft,
      tu,
    ],
  );

  const removeRecoveryPage = useCallback(
    (index: number) => {
      if (draftRef.current !== draft || isSubmissionBusy("recovered-report"))
        return;
      replaceDraft(draft.filter((_, current) => current !== index));
    },
    [draft, isSubmissionBusy, replaceDraft],
  );

  const moveRecoveryPage = useCallback(
    (index: number, direction: -1 | 1) => {
      if (draftRef.current !== draft || isSubmissionBusy("recovered-report"))
        return;
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= draft.length) return;
      const next = [...draft];
      const [page] = next.splice(index, 1);
      if (!page) return;
      next.splice(targetIndex, 0, page);
      replaceDraft(next);
    },
    [draft, isSubmissionBusy, replaceDraft],
  );

  const uploadRecoveredReport = useCallback(
    (pages: File[], existingId?: string) => {
      if (
        !mounted.current ||
        isSubmissionBusy("recovered-report") ||
        draftRef.current.some((page) => page.status !== "ready") ||
        (singleSubmission && !matchesDraft(draftRef.current, pages))
      )
        return;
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
          recoveredReport: true,
          fileName: title,
          size: totalSize,
          progress: 0,
          status: "pending",
        }),
      );

      queuedUploadsRef.current.push({ id, pages: [...pages], title });
      processQueuedUploadsRef.current();
    },
    [
      disabled,
      disabledMessage,
      isSubmissionBusy,
      maxFileSizeMb,
      singleSubmission,
      tu,
    ],
  );

  const startRecoveredReportUpload = useCallback(() => {
    if (draft === draftRef.current && !recoveryBlocked)
      uploadRecoveredReport(recoveryPages);
  }, [draft, recoveryBlocked, recoveryPages, uploadRecoveredReport]);

  const retryUpload = useCallback(
    (id: string) => {
      const payload = retryPayloadsRef.current.get(id);
      if (
        !payload ||
        disabled ||
        isSubmissionBusy(payload.kind) ||
        activeRequestsRef.current.has(id) ||
        normalizingUploadIdsRef.current.has(id) ||
        queuedUploadsRef.current.some((upload) => upload.id === id)
      )
        return;

      cancelledUploadIdsRef.current.delete(id);
      if (payload.kind === "recovered-report") {
        uploadRecoveredReport(payload.pages, id);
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
    [
      disabled,
      isSubmissionBusy,
      mutateUpload,
      queueHeicFile,
      uploadRecoveredReport,
    ],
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

  return {
    uploadList,
    recoveryPages,
    draft,
    recoveryBlocked,
    canRetryDraft: (id: string) => {
      const payload = retryPayloadsRef.current.get(id);
      if (payload?.kind === "recovered-report")
        return (
          !recoveryBlocked &&
          (!singleSubmission || matchesDraft(draft, payload.pages))
        );
      return !singleSubmission || !draft.length;
    },
    queueFiles,
    appendRecoveryPages,
    removeRecoveryPage,
    moveRecoveryPage,
    startRecoveredReportUpload,
    retryUpload,
    cancelUpload,
  };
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
