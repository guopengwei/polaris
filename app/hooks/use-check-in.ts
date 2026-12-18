import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Command } from "~/lib/v2/commands";
import { useViewPost } from "~/v2/session-view";

type CheckIn = Extract<Command, { kind: "checkin" }>;
type Attempt = { key: string; input?: CheckIn };
type Receipt = { id: string; shared: boolean };

// Session storage can be unavailable. Only opaque identifiers are persisted.
// Text and recipient choices stay in memory until confirmation or navigation.
function marker(slot: string, value?: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(slot);
    else if (value) sessionStorage.setItem(slot, value);
    else return sessionStorage.getItem(slot);
  } catch {}
  return null;
}

export function useCheckIn(
  caseId: string,
  slot: string,
  reset: () => void,
  refresh: () => Promise<void>,
) {
  const post = useViewPost();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState<Attempt>();
  const [saved, setSaved] = useState<Receipt>();
  const [rejected, setRejected] = useState(false);
  const base = `/api/cases/${caseId}/`;
  function forget() {
    marker(slot, null);
    setPending(undefined);
  }
  function confirm(receipt: Receipt) {
    forget();
    reset();
    setSaved(receipt);
    void refresh().catch(() => {});
  }
  async function request(path: string, body: unknown) {
    return post(base + path, {
      signal: AbortSignal.timeout(10000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  async function lookup(key: string) {
    const response = await request("check-in-receipt", { key });
    if (!response.ok) return;
    const receipt: Receipt | null = await response.json();
    if (
      receipt &&
      typeof receipt.id === "string" &&
      typeof receipt.shared === "boolean"
    )
      confirm(receipt);
  }
  async function run(attempt: Attempt, write: boolean) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setPending(attempt);
    setSaved(undefined);
    setRejected(false);
    const { key, input } = attempt;
    try {
      if (write && input) {
        marker(slot, key);
        const response = await request("actions", attempt).catch(() => null);
        if (response?.ok) {
          const result = await response.json().catch(() => null);
          if (
            result &&
            typeof result === "object" &&
            "id" in result &&
            typeof result.id === "string"
          ) {
            confirm({ id: result.id, shared: !!input.team });
            return;
          }
        }
        if (response && [400, 403, 404, 409].includes(response.status)) {
          forget();
          setRejected(true);
          void refresh().catch(() => {});
          return;
        }
      }
      // Lookup never dispatches or recreates an entry. An empty result can
      // race an earlier write, so retain the key for explicit reconciliation.
      await lookup(key);
    } catch {
      // Keep the uncertain state and let the patient check again.
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const resume = useEffectEvent(() => {
    const key = marker(slot);
    if (key && /^[a-f0-9-]{36}$/.test(key)) void run({ key }, false);
    setReady(true);
  });
  const reconnect = useEffectEvent(() => {
    if (pending) void run(pending, false);
  });
  useEffect(() => {
    resume();
    const online = () => reconnect();
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, []);
  return {
    busy: busy || !ready,
    pending,
    saved,
    rejected,
    edit: () => {
      setSaved(undefined);
      setRejected(false);
    },
    check: () => pending && run(pending, false),
    retry: () => pending?.input && run(pending, true),
    dismiss: () => {
      if (!lock.current) {
        forget();
        reset();
      }
    },
    submit: (input: CheckIn) => {
      if (ready && !pending)
        void run(
          { key: input.voice?.consent ?? crypto.randomUUID(), input },
          true,
        );
    },
  };
}
