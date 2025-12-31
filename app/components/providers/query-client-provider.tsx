import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";

interface QueryClientProviderProps {
  children: React.ReactNode;
  enableDevtools?: boolean;
}

export function QueryClientProviderWrapper({
  children,
  enableDevtools = process.env.NODE_ENV === "development",
}: QueryClientProviderProps) {
  const [Devtools, setDevtools] = useState<
    typeof import("@tanstack/react-query-devtools").ReactQueryDevtools | null
  >(null);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Data is considered fresh for 5 minutes
            staleTime: 5 * 60 * 1000,
            // Garbage collection time for unused data
            gcTime: 10 * 60 * 1000,
            // Don't refetch on window focus by default
            refetchOnWindowFocus: false,
            // Retry failed requests 2 times
            retry: 2,
            // Retry with exponential backoff
            retryDelay: (attemptIndex) =>
              Math.min(1000 * 2 ** attemptIndex, 30000),
          },
          mutations: {
            // Retry mutations once
            retry: 1,
          },
        },
      }),
  );

  useEffect(() => {
    if (!enableDevtools) {
      return;
    }

    let cancelled = false;

    void import("@tanstack/react-query-devtools").then(
      ({ ReactQueryDevtools }) => {
        if (cancelled) return;
        setDevtools(() => ReactQueryDevtools);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [enableDevtools]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {enableDevtools &&
        (Devtools ? (
          <Devtools
            initialIsOpen={false}
            buttonPosition="bottom-left"
            position="bottom"
          />
        ) : null)}
    </QueryClientProvider>
  );
}
