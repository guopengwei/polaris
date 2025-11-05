import {
  type DocumentStatus,
  type DocumentStatusSummary,
  type DocumentsQueryOptions,
  getDocumentStatusSummary,
  getPatientDocuments,
  type PatientDocumentSummary,
} from "~/lib/services/patient-dashboard.server";
import { useInfiniteScroll, usePrefetch, useSmartQuery } from "./use-query";

type DocumentQueryInput =
  | DocumentsQueryOptions
  | DocumentStatus
  | null
  | undefined;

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
    fetcher: () => getPatientDocuments(patientId, normalized),
    staleTime: 2 * 60 * 1000, // 2 minutes - documents change frequently
    cacheTime: 5 * 60 * 1000, // 5 minutes cache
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
    const documents = await getPatientDocuments(patientId, options);
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;

    return {
      data: documents.slice(startIndex, endIndex),
      hasMore: documents.length === limit,
      totalCount: documents.length,
    };
  };

  return useInfiniteScroll({
    key: ["documents", patientId, status, "infinite"],
    fetcher,
    pageSize: 20,
    staleTime: 2 * 60 * 1000,
  });
}

// Hook for document status summary
export function useDocumentStatusSummary(patientId: string) {
  return useSmartQuery<DocumentStatusSummary>({
    key: ["document-status-summary", patientId],
    fetcher: () => getDocumentStatusSummary(patientId),
    staleTime: 30 * 1000, // 30 seconds - status changes frequently
    cacheTime: 2 * 60 * 1000, // 2 minutes cache
    refetchOnWindowFocus: true, // Refetch on focus for status updates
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
      () => getPatientDocuments(patientId, normalized),
      { staleTime: 2 * 60 * 1000 },
    );
  };

  const prefetchStatusSummary = (patientId: string) => {
    prefetch(
      ["document-status-summary", patientId],
      () => getDocumentStatusSummary(patientId),
      { staleTime: 30 * 1000 },
    );
  };

  return {
    prefetchDocuments,
    prefetchStatusSummary,
  };
}
