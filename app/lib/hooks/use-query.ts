import {
  type QueryKey,
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";

// Generic query options with sensible defaults
interface SmartQueryOptions<TData>
  extends Omit<UseQueryOptions<TData>, "queryKey" | "queryFn"> {
  key: QueryKey;
  fetcher: () => Promise<TData>;
  staleTime?: number;
  cacheTime?: number;
  refetchOnWindowFocus?: boolean;
  retry?: number;
}

// Smart hook for data fetching with caching
export function useSmartQuery<TData>({
  key,
  fetcher,
  staleTime = 5 * 60 * 1000, // 5 minutes
  cacheTime = 10 * 60 * 1000, // 10 minutes
  refetchOnWindowFocus = false,
  retry = 2,
  ...options
}: SmartQueryOptions<TData>) {
  return useQuery({
    queryKey: key,
    queryFn: fetcher,
    staleTime,
    gcTime: cacheTime,
    refetchOnWindowFocus,
    retry,
    ...options,
  });
}

// Smart mutation hook with optimistic updates
interface SmartMutationOptions<TData, TVariables, TContext>
  extends Omit<
    UseMutationOptions<TData, Error, TVariables, TContext>,
    "mutationFn"
  > {
  mutationFn: (variables: TVariables) => Promise<TData>;
  invalidateQueries?: QueryKey[];
  updateCache?: (queryClient: any, variables: TVariables, data: TData) => void;
  rollbackCache?: (
    queryClient: any,
    variables: TVariables,
    context?: TContext,
  ) => void;
}

export function useSmartMutation<
  TData = unknown,
  TVariables = void,
  TContext = { previousData: Record<string, any> },
>({
  invalidateQueries = [],
  updateCache,
  rollbackCache,
  ...options
}: SmartMutationOptions<TData, TVariables, TContext>) {
  const queryClient = useQueryClient();

  return useMutation({
    ...options,
    onMutate: async (variables, context) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: invalidateQueries });

      // Snapshot the previous value
      const previousData = invalidateQueries.reduce(
        (acc, queryKey) => {
          acc[JSON.stringify(queryKey)] = queryClient.getQueryData(queryKey);
          return acc;
        },
        {} as Record<string, any>,
      );

      // Call the original onMutate if provided
      const originalContext = await options.onMutate?.(variables, context);

      // Optimistically update cache
      if (updateCache) {
        updateCache(queryClient, variables, {} as TData);
      }

      // Return a context with the snapshot value merged with original context
      return { ...originalContext, previousData } as TContext;
    },
    onError: (err, variables, context) => {
      // Rollback on error
      if (rollbackCache && context?.previousData) {
        Object.entries(context.previousData).forEach(([queryKeyStr, data]) => {
          const queryKey = JSON.parse(queryKeyStr);
          queryClient.setQueryData(queryKey, data);
        });
      }

      // Call original onError if provided
      options.onError?.(err, variables, context, undefined);
    },
    onSettled: (data, error, variables, context) => {
      // Invalidate and refetch
      invalidateQueries.forEach((queryKey) => {
        queryClient.invalidateQueries({ queryKey });
      });

      // Call original onSettled if provided
      options.onSettled?.(data, error, variables, context, undefined);
    },
  });
}

// Hook for infinite scrolling
export function useInfiniteScroll<TData>({
  key,
  fetcher,
  initialPage = 1,
  pageSize = 20,
  staleTime = 5 * 60 * 1000,
  getNextPageParam: customGetNextPageParam,
}: {
  key: QueryKey;
  fetcher: (
    page: number,
    pageSize: number,
  ) => Promise<{
    data: TData[];
    hasMore: boolean;
    totalCount?: number;
  }>;
  initialPage?: number;
  pageSize?: number;
  staleTime?: number;
  getNextPageParam?: (lastPage: any, allPages: any[]) => number | undefined;
}) {
  const result = useQuery({
    queryKey: [...key, "infinite"],
    queryFn: async () => {
      const allPages: TData[][] = [];
      let currentPage = initialPage;
      let hasMore = true;
      let totalCount = 0;

      while (hasMore && allPages.length < 5) {
        // Limit to 5 pages initially
        const pageData = await fetcher(currentPage, pageSize);
        allPages.push(pageData.data);
        hasMore = pageData.hasMore;
        totalCount = pageData.totalCount || totalCount;
        currentPage++;

        if (!hasMore) break;
      }

      return {
        pages: allPages,
        pageParams: Array.from(
          { length: allPages.length },
          (_, i) => initialPage + i,
        ),
        hasMore,
        totalCount,
      };
    },
    staleTime,
    refetchOnWindowFocus: false,
  });

  const loadMore = useCallback(async () => {
    if (!result.data?.hasMore) return;

    const lastPage = result.data.pages.length;
    const nextPage = initialPage + lastPage;

    const pageData = await fetcher(nextPage, pageSize);

    result.refetch();
  }, [result.data?.pages, result, fetcher, initialPage, pageSize]);

  return {
    ...result,
    data: result.data?.pages.flat() || [],
    hasMore: result.data?.hasMore || false,
    totalCount: result.data?.totalCount || 0,
    loadMore,
    isLoadingMore: result.isFetching && (result.data?.pages?.length || 0) > 0,
  };
}

// Prefetch hook for background data loading
export function usePrefetch() {
  const queryClient = useQueryClient();

  const prefetch = useCallback(
    <TData>(
      key: QueryKey,
      fetcher: () => Promise<TData>,
      options?: Partial<SmartQueryOptions<TData>>,
    ) => {
      queryClient.prefetchQuery({
        queryKey: key,
        queryFn: fetcher,
        staleTime: options?.staleTime || 5 * 60 * 1000,
        gcTime: options?.cacheTime || 10 * 60 * 1000,
      });
    },
    [queryClient],
  );

  return { prefetch };
}

// Cache management utilities
export function useCacheUtils() {
  const queryClient = useQueryClient();

  const invalidate = useCallback(
    (key: QueryKey) => {
      queryClient.invalidateQueries({ queryKey: key });
    },
    [queryClient],
  );

  const setData = useCallback(
    (key: QueryKey, data: any) => {
      queryClient.setQueryData(key, data);
    },
    [queryClient],
  );

  const getData = useCallback(
    (key: QueryKey) => {
      return queryClient.getQueryData(key);
    },
    [queryClient],
  );

  const remove = useCallback(
    (key: QueryKey) => {
      queryClient.removeQueries({ queryKey: key });
    },
    [queryClient],
  );

  const clear = useCallback(() => {
    queryClient.clear();
  }, [queryClient]);

  return {
    invalidate,
    setData,
    getData,
    remove,
    clear,
  };
}
