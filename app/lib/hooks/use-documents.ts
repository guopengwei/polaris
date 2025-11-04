import {
  type DocumentStatusSummary,
  type DocumentsQueryOptions,
  getDocumentStatusSummary,
  getPatientDocuments,
  type PatientDocumentSummary,
} from "~/lib/services/patient-dashboard.server";
import { useInfiniteScroll, usePrefetch, useSmartQuery } from "./use-query";

// Hook for fetching documents with smart caching
export function useDocuments(
  patientId: string,
  status?: DocumentsQueryOptions,
) {
  return useSmartQuery<PatientDocumentSummary[]>({
    key: ["documents", patientId, status],
    fetcher: () => getPatientDocuments(patientId, status || undefined),
    staleTime: 2 * 60 * 1000, // 2 minutes - documents change frequently
    cacheTime: 5 * 60 * 1000, // 5 minutes cache
    retry: 3,
  });
}

// Hook for infinite scrolling documents
export function useInfiniteDocuments(
  patientId: string,
  status?: DocumentsQueryOptions,
) {
  const fetcher = async (page: number, pageSize: number) => {
    const documents = await getPatientDocuments(patientId, status || undefined);
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;

    return {
      data: documents.slice(startIndex, endIndex),
      hasMore: endIndex < documents.length,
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
    status?: DocumentsQueryOptions,
  ) => {
    prefetch(
      ["documents", patientId, status],
      () => getPatientDocuments(patientId, status || undefined),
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
