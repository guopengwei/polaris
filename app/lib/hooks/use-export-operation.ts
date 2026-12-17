import { useCallback, useRef } from "react";

// Keep the same opaque key after an uncertain response or a tab reload. The
// next deliberate request gets a fresh key after the server acknowledges this
// operation. Storage is tab-local and holds neither patient names nor payloads.
export function useExportOperation() {
  const active = useRef<{ storageKey: string; operationId: string } | null>(
    null,
  );
  const prepare = useCallback(
    (form: FormData, context: string, consentId: string, revision: string) => {
      const storageKey = `polaris:export-operation:v1:${JSON.stringify([context, consentId, revision])}`;
      let operationId =
        active.current?.storageKey === storageKey
          ? active.current.operationId
          : undefined;
      try {
        operationId ??= sessionStorage.getItem(storageKey) ?? undefined;
      } catch {
        // Private browsing or blocked storage still supports in-page retries.
      }
      operationId ??= crypto.randomUUID();
      try {
        sessionStorage.setItem(storageKey, operationId);
      } catch {
        // The live key is retained below.
      }
      active.current = { storageKey, operationId };
      form.set("operationId", operationId);
      form.set("observedConsentRevision", revision);
    },
    [],
  );
  const acknowledge = useCallback(() => {
    const operation = active.current;
    if (!operation) return;
    try {
      if (
        sessionStorage.getItem(operation.storageKey) === operation.operationId
      )
        sessionStorage.removeItem(operation.storageKey);
    } catch {
      // There is no stored retry to clear.
    }
    active.current = null;
  }, []);
  return { prepare, acknowledge } as const;
}
