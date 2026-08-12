import { useEffect, useRef, useState } from "react";

import type {
  DocumentStatus,
  DocumentStatusSummary,
  DocumentsListResponse,
  DocumentsQueryOptions,
  PatientDocumentSummary,
} from "~/lib/services/patient-dashboard.server";
import { useInfiniteScroll, usePrefetch, useSmartQuery } from "./use-query";

type DocumentQueryInput =
  | DocumentsQueryOptions
  | DocumentStatus
  | null
  | undefined;

const DOCUMENTS_ENDPOINT = "/api/patients" as const;
const ACTIVE_DOCUMENT_STATUSES: DocumentStatus[] = [
  "pending",
  "processing",
  "manual_review",
];
const DOCUMENTS_POLL_INTERVAL_MS = 5_000;
const STATUS_POLL_INTERVAL_MS = 10_000;
const INFINITE_DOCUMENTS_PAGE_SIZE = 20;

function useForegroundPolling(
  enabled: boolean,
  callback: () => unknown,
  intervalMs: number,
) {
  useEffect(() => {
    if (!enabled) return undefined;

    let timeout: number | undefined;
    let disposed = false;
    const canPoll = () =>
      document.visibilityState === "visible" && navigator.onLine;
    const clear = () => {
      if (timeout !== undefined) window.clearTimeout(timeout);
      timeout = undefined;
    };
    const schedule = () => {
      clear();
      if (!disposed && canPoll()) {
        timeout = window.setTimeout(run, intervalMs);
      }
    };
    const run = () => {
      if (!canPoll()) {
        schedule();
        return;
      }
      Promise.resolve(callback())
        .catch(() => undefined)
        .finally(schedule);
    };
    const resume = () => {
      if (canPoll()) schedule();
      else clear();
    };

    schedule();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    window.addEventListener("offline", resume);

    return () => {
      disposed = true;
      clear();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", resume);
    };
  }, [callback, enabled, intervalMs]);
}

function normalizeDocumentQuery(
  input: DocumentQueryInput,
  fallbackLimit?: number,
): DocumentsQueryOptions | undefined {
  if (!input) {
    return fallbackLimit ? { limit: fallbackLimit } : undefined;
  }

  if (typeof input === "string") {
    const options: DocumentsQueryOptions = { status: input };
    if (fallbackLimit) {
      options.limit = fallbackLimit;
    }
    return options;
  }

  if (fallbackLimit && typeof input.limit === "undefined") {
    return { ...input, limit: fallbackLimit };
  }

  return input;
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) {
    const message = await safeErrorMessage(response);
    throw new Error(message);
  }
  return (await response.json()) as T;
}

async function safeErrorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.clone().json()) as { error?: string };
    if (payload?.error) {
      return payload.error;
    }
  } catch (_error) {
    // ignore JSON parsing issues and fall back to status text
  }
  return response.statusText || String(response.status);
}

function buildDocumentsUrl(
  patientId: string,
  options?: DocumentsQueryOptions,
): string {
  const search = new URLSearchParams();
  if (options?.status) {
    search.set("status", options.status);
  }
  if (typeof options?.limit === "number") {
    search.set("limit", String(options.limit));
  }
  const query = search.toString();
  const base = `${DOCUMENTS_ENDPOINT}/${patientId}/documents`;
  return query ? `${base}?${query}` : base;
}

function buildStatusSummaryUrl(patientId: string): string {
  return `${DOCUMENTS_ENDPOINT}/${patientId}/documents/status-summary`;
}

function buildDocumentsWithSummaryUrl(
  patientId: string,
  options?: DocumentsQueryOptions,
): string {
  const url = buildDocumentsUrl(patientId, options);
  return url.includes("?")
    ? `${url}&includeSummary=1`
    : `${url}?includeSummary=1`;
}

async function requestPatientDocuments(
  patientId: string,
  options?: DocumentsQueryOptions,
) {
  const url = buildDocumentsUrl(patientId, options);
  return fetchJson<PatientDocumentSummary[]>(url);
}

async function requestPatientDocumentsWithStatusSummary(
  patientId: string,
  options?: DocumentsQueryOptions,
) {
  const url = buildDocumentsWithSummaryUrl(patientId, options);
  return fetchJson<DocumentsListResponse>(url);
}

async function requestDocumentStatusSummary(patientId: string) {
  const url = buildStatusSummaryUrl(patientId);
  return fetchJson<DocumentStatusSummary>(url);
}

// Hook for fetching documents with smart caching
export function useDocuments(patientId: string, status?: DocumentQueryInput) {
  const normalized = normalizeDocumentQuery(status);

  return useSmartQuery<PatientDocumentSummary[]>({
    key: [
      "documents",
      patientId,
      normalized?.status ?? null,
      normalized?.limit ?? null,
    ],
    fetcher: () => requestPatientDocuments(patientId, normalized),
    staleTime: 2 * 60 * 1000,
    cacheTime: 5 * 60 * 1000,
    retry: 3,
    refetchIntervalInBackground: false,
    refetchInterval: (query) => {
      const data = query.state.data as PatientDocumentSummary[] | undefined;
      if (!Array.isArray(data)) {
        return DOCUMENTS_POLL_INTERVAL_MS;
      }
      const hasActiveDocuments = data.some((doc) =>
        ACTIVE_DOCUMENT_STATUSES.includes(doc.status),
      );
      return hasActiveDocuments ? DOCUMENTS_POLL_INTERVAL_MS : false;
    },
  });
}

export function useDocumentsWithStatusSummary(
  patientId: string,
  status?: DocumentQueryInput,
) {
  const normalized = normalizeDocumentQuery(status);

  return useSmartQuery<DocumentsListResponse>({
    key: [
      "documents-with-status-summary",
      patientId,
      normalized?.status ?? null,
      normalized?.limit ?? null,
    ],
    fetcher: () =>
      requestPatientDocumentsWithStatusSummary(patientId, normalized),
    staleTime: 2 * 60 * 1000,
    cacheTime: 5 * 60 * 1000,
    retry: 3,
  });
}

// Hook for infinite scrolling documents
export function useInfiniteDocuments(
  patientId: string,
  status?: DocumentQueryInput,
) {
  const fetcher = async (page: number, pageSize: number) => {
    const baseOptions = normalizeDocumentQuery(status);
    const requestedLimit =
      typeof baseOptions?.limit === "number" && !Number.isNaN(baseOptions.limit)
        ? baseOptions.limit
        : undefined;
    const limit = Math.max(page * pageSize, requestedLimit ?? 0);
    const options = baseOptions ? { ...baseOptions, limit } : { limit };
    const documents = await requestPatientDocuments(patientId, options);
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;

    return {
      data: documents.slice(startIndex, endIndex),
      hasMore: documents.length === limit,
      totalCount: documents.length,
    };
  };

  const infiniteQuery = useInfiniteScroll({
    key: ["documents", patientId, status, "infinite"],
    fetcher,
    pageSize: 20,
    staleTime: 2 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  const { data: documents = [], refetch } = infiniteQuery;
  const shouldPoll = documents.some((doc) =>
    ACTIVE_DOCUMENT_STATUSES.includes(doc.status),
  );

  useForegroundPolling(shouldPoll, refetch, DOCUMENTS_POLL_INTERVAL_MS);

  return infiniteQuery;
}

export function useInfiniteDocumentsWithStatusSummary(
  patientId: string,
  status?: DocumentQueryInput,
) {
  const baseOptions = normalizeDocumentQuery(status);
  const baseLimit = Math.max(
    typeof baseOptions?.limit === "number" && !Number.isNaN(baseOptions.limit)
      ? baseOptions.limit
      : 0,
    INFINITE_DOCUMENTS_PAGE_SIZE,
  );
  const [requestedLimit, setRequestedLimit] = useState(baseLimit);
  const statusKey = baseOptions?.status ?? null;
  const resetKey = `${patientId}:${statusKey ?? ""}:${baseLimit}`;
  const previousResetKeyRef = useRef(resetKey);

  useEffect(() => {
    if (previousResetKeyRef.current !== resetKey) {
      previousResetKeyRef.current = resetKey;
      setRequestedLimit(baseLimit);
    }
  }, [baseLimit, resetKey]);

  const fetchCurrentLimit = async () => {
    const options = baseOptions
      ? { ...baseOptions, limit: requestedLimit }
      : { limit: requestedLimit };
    const response = await requestPatientDocumentsWithStatusSummary(
      patientId,
      options,
    );
    const documents = response.documents;

    return {
      documents,
      hasMore: documents.length === requestedLimit,
      statusSummary: response.statusSummary,
      totalCount: documents.length,
    };
  };

  const infiniteQuery = useSmartQuery<{
    documents: PatientDocumentSummary[];
    statusSummary?: DocumentStatusSummary;
    hasMore: boolean;
    totalCount: number;
  }>({
    key: [
      "documents-with-status-summary",
      patientId,
      statusKey,
      requestedLimit,
      "infinite",
    ],
    fetcher: fetchCurrentLimit,
    staleTime: 2 * 60 * 1000,
    cacheTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  const documents = infiniteQuery.data?.documents ?? [];
  const statusSummary = infiniteQuery.data?.statusSummary;
  const hasMore = infiniteQuery.data?.hasMore ?? false;
  const totalCount = infiniteQuery.data?.totalCount ?? 0;
  const { refetch } = infiniteQuery;
  const hasActiveDocuments = documents.some((doc) =>
    ACTIVE_DOCUMENT_STATUSES.includes(doc.status),
  );
  const pendingCount =
    (statusSummary?.perStatus.pending ?? 0) +
    (statusSummary?.perStatus.processing ?? 0);
  const shouldPoll = hasActiveDocuments || pendingCount > 0;

  useForegroundPolling(shouldPoll, refetch, DOCUMENTS_POLL_INTERVAL_MS);

  const loadMore = async () => {
    if (!hasMore) return;
    setRequestedLimit((current) => current + INFINITE_DOCUMENTS_PAGE_SIZE);
  };

  return {
    ...infiniteQuery,
    data: documents,
    hasMore,
    totalCount,
    loadMore,
    isLoadingMore: infiniteQuery.isFetching && documents.length > 0,
    statusSummary,
    isStatusSummaryLoading: infiniteQuery.isLoading && !statusSummary,
    refetchStatusSummary: refetch,
  };
}

// Hook for document status summary
export function useDocumentStatusSummary(patientId: string) {
  return useSmartQuery<DocumentStatusSummary>({
    key: ["document-status-summary", patientId],
    fetcher: () => requestDocumentStatusSummary(patientId),
    staleTime: 30 * 1000,
    cacheTime: 2 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: false,
    refetchInterval: (query) => {
      const summary = query.state.data as DocumentStatusSummary | undefined;
      if (!summary) {
        return STATUS_POLL_INTERVAL_MS;
      }
      const pendingCount =
        (summary.perStatus.pending ?? 0) + (summary.perStatus.processing ?? 0);
      return pendingCount > 0 ? STATUS_POLL_INTERVAL_MS : false;
    },
  });
}

// Hook for prefetching documents
export function useDocumentPrefetch() {
  const { prefetch } = usePrefetch();

  const prefetchDocuments = (
    patientId: string,
    status?: DocumentQueryInput,
  ) => {
    const normalized = normalizeDocumentQuery(status);
    prefetch(
      [
        "documents",
        patientId,
        normalized?.status ?? null,
        normalized?.limit ?? null,
      ],
      () => requestPatientDocuments(patientId, normalized),
      { staleTime: 2 * 60 * 1000 },
    );
  };

  const prefetchStatusSummary = (patientId: string) => {
    prefetch(
      ["document-status-summary", patientId],
      () => requestDocumentStatusSummary(patientId),
      { staleTime: 30 * 1000 },
    );
  };

  return {
    prefetchDocuments,
    prefetchStatusSummary,
  };
}
