import { useCallback, useEffect, useRef } from "react";

type PollingSignatureRevalidationOptions = {
  isActive: boolean;
  revalidate: () => void;
};

type HandleSignatureOptions = {
  revalidateOnFirstSignature?: boolean;
  revalidateOnlyWhen?: () => boolean;
};

export function usePollingSignatureRevalidation({
  isActive,
  revalidate,
}: PollingSignatureRevalidationOptions) {
  const previousSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isActive) {
      previousSignatureRef.current = null;
    }
  }, [isActive]);

  return useCallback(
    (
      signature: string | null | undefined,
      options: HandleSignatureOptions = {},
    ) => {
      if (!signature) return;

      const previousSignature = previousSignatureRef.current;
      previousSignatureRef.current = signature;

      if (previousSignature === null) {
        if (options.revalidateOnFirstSignature ?? true) {
          if (options.revalidateOnlyWhen && !options.revalidateOnlyWhen()) {
            return;
          }
          revalidate();
        }
        return;
      }

      if (previousSignature !== signature) {
        if (options.revalidateOnlyWhen && !options.revalidateOnlyWhen()) {
          return;
        }
        revalidate();
      }
    },
    [revalidate],
  );
}
