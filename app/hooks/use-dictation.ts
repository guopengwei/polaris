import { useCallback, useEffect, useRef, useState } from "react";
import { useHydrated } from "~/hooks/use-hydrated";
import { checkInConsent, localDictation } from "~/lib/v2/drafts";
import { useCopy } from "~/v2/language";
import { useViewPost } from "~/v2/session-view";

export function useDictation({
  caseId,
  purpose,
  busy,
  onStart,
  onText,
}: {
  caseId: string;
  purpose: "checkin" | "visit";
  busy: boolean;
  onStart: () => void;
  onText: (words: string, permission: string) => void;
}) {
  const { lang } = useCopy();
  const ready = useHydrated();
  const post = useViewPost();
  const [consent, setConsent] = useState(false);
  const [listening, setListening] = useState(false);
  const [failed, setFailed] = useState(false);
  const generation = useRef(0);
  const session = useRef<Awaited<ReturnType<typeof localDictation>> | null>(
    null,
  );
  const abandon = useCallback(() => {
    generation.current++;
    const active = session.current;
    session.current = null;
    try {
      active?.abort();
    } catch {
      // A disconnected engine may already have ended. Its callbacks are stale.
    }
  }, []);
  const stop = useCallback(() => {
    abandon();
    setFailed(false);
    setListening(false);
    setConsent(false);
  }, [abandon]);
  useEffect(() => abandon, [abandon]);
  useEffect(() => {
    if (!listening) return;
    const end = () => {
      stop();
      setFailed(true);
    };
    const hide = () => {
      if (document.hidden) end();
    };
    const timer = window.setTimeout(end, 60_000);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", end);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", end);
    };
  }, [listening, stop]);
  async function dictate() {
    if (!ready || !consent || busy || listening || document.hidden) return;
    onStart();
    const attempt = ++generation.current;
    setFailed(false);
    setListening(true);
    try {
      const engine = await localDictation(lang);
      if (attempt !== generation.current) return;
      // Recording consent is separate from sending text. Never start a
      // recognizer after an ambiguous write or from an earlier attempt.
      const input =
        purpose === "checkin"
          ? checkInConsent
          : { kind: "dictation", consent: true, policy: "device-only-v1" };
      const response = await post(`/api/cases/${caseId}/actions`, {
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({ input, key: crypto.randomUUID() }),
      });
      if (!response.ok) throw new Error();
      const permission = (await response.json()) as { id?: unknown };
      if (typeof permission.id !== "string" || !permission.id)
        throw new Error();
      const id = permission.id;
      if (attempt !== generation.current) return;
      if (document.hidden) throw new Error();
      session.current = engine;
      engine.onerror = () => {
        if (attempt === generation.current) {
          stop();
          setFailed(true);
        }
      };
      engine.onend = engine.onerror;
      engine.onresult = (e) => {
        if (attempt !== generation.current) return;
        const result = e.results[0]?.[0]?.transcript;
        if (document.hidden || !result?.trim()) {
          engine.onerror();
          return;
        }
        onText(result, id);
        stop();
      };
      engine.start();
    } catch {
      if (attempt === generation.current) {
        stop();
        setFailed(true);
      }
    }
  }
  return { consent, setConsent, ready, busy, failed, listening, stop, dictate };
}
