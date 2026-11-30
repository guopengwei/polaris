import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type {
  DocumentStatus,
  DocumentsListResponse,
  DocumentsQueryOptions,
} from "~/lib/services/patient-dashboard.server";
import { useForegroundTask } from "./use-foreground-task";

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

const INFINITE_DOCUMENTS_PAGE_SIZE = 20;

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

function buildDocumentsWithSummaryUrl(
  patientId: string,
  options?: DocumentsQueryOptions,
): string {
  const url = buildDocumentsUrl(patientId, options);
  return url.includes("?")
    ? `${url}&includeSummary=1`
    : `${url}?includeSummary=1`;
}

async function requestPatientDocumentsWithStatusSummary(
  patientId: string,
  options?: DocumentsQueryOptions,
) {
  const url = buildDocumentsWithSummaryUrl(patientId, options);
  return fetchJson<DocumentsListResponse>(url);
}

export function useInfiniteDocumentsWithStatusSummary(
  patientId: string,
  status?: DocumentQueryInput,
) {
  const baseOptions = typeof status === "string" ? { status } : status;
  const baseLimit = Math.max(
    typeof baseOptions?.limit === "number" && !Number.isNaN(baseOptions.limit)
      ? baseOptions.limit
      : 0,
    INFINITE_DOCUMENTS_PAGE_SIZE,
  );
  const statusKey = baseOptions?.status ?? null;
  const [page, setPage] = useState({
    patientId,
    statusKey,
    limit: baseLimit,
    baseLimit,
  });
  const currentScope =
    page.patientId === patientId &&
    page.statusKey === statusKey &&
    page.baseLimit === baseLimit;
  const requestedLimit = currentScope ? page.limit : baseLimit;
  if (!currentScope) {
    setPage({ patientId, statusKey, limit: baseLimit, baseLimit });
  }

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

  const infiniteQuery = useQuery({
    queryKey: [
      "documents-with-status-summary",
      patientId,
      statusKey,
      requestedLimit,
    ],
    queryFn: fetchCurrentLimit,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    retry: 2,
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

  useForegroundTask({
    scope: shouldPoll ? patientId : null,
    intervalMs: DOCUMENTS_POLL_INTERVAL_MS,
    requireOnline: true,
    intervalFrom: "finish",
    run: () => Promise.resolve(refetch()).catch(() => undefined),
  });

  const loadMore = async () => {
    if (!hasMore) return;
    setPage((current) => ({
      ...current,
      limit: current.limit + INFINITE_DOCUMENTS_PAGE_SIZE,
    }));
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
