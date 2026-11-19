import { CircleAlertIcon } from "lucide-react";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { Link, useLocation, useRevalidator } from "react-router";
import { useAttentionCopy } from "~/lib/i18n/attention-copy";
import type { PatientActions } from "~/lib/patient-actions";
import { PatientActionList } from "./action-list";

export function WorkspaceAttention({
  actions,
  basePath,
}: {
  actions: PatientActions;
  basePath: string;
}) {
  const copy = useAttentionCopy();
  const location = useLocation();
  const returnTo = encodeURIComponent(location.pathname + location.search);
  const [Panel, setPanel] = useState<ComponentType<{
    patientId: string;
  }> | null>(null);
  const openedIssue = new URLSearchParams(location.search).get("attention");
  useEffect(() => {
    if (openedIssue && !Panel) {
      void import("./resolution-panel").then((module) =>
        setPanel(() => module.PatientResolutionPanel),
      );
    }
  }, [openedIssue, Panel]);
  const { revalidate } = useRevalidator();
  const handledSignature = useRef(actions.signature);
  useEffect(() => {
    if (!actions.counts.total) return;
    const url = `/api/patients/${encodeURIComponent(actions.patientId)}/actions?returnTo=${returnTo}`;
    let inFlight: AbortController | null = null;
    // Polling is advisory. Router fetcher transport errors escape to the page
    // error boundary, so a dropped connection would replace the workspace.
    const poll = async () => {
      if (document.hidden || inFlight) return;
      const controller = new AbortController();
      inFlight = controller;
      try {
        const response = await fetch(url, {
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
        if (response.redirected) {
          const destination = new URL(response.url);
          if (
            destination.origin === window.location.origin &&
            destination.pathname === "/auth/sign-in"
          )
            window.location.assign(destination.href);
          return;
        }
        if (!response.ok) return;
        const latest = (await response.json()) as PatientActions;
        if (latest.signature !== handledSignature.current) {
          handledSignature.current = latest.signature;
          revalidate();
        }
      } catch {
        // The next poll retries after a lost connection.
      } finally {
        if (inFlight === controller) inFlight = null;
      }
    };
    const timer = setInterval(() => void poll(), 15000);
    return () => {
      clearInterval(timer);
      inFlight?.abort();
    };
  }, [actions.counts.total, actions.patientId, returnTo, revalidate]);
  const current = actions;
  const onIndex = location.pathname.endsWith("/needs-attention");
  return (
    <>
      {!onIndex && current.counts.total > 0 && (
        <details className="rounded-lg border bg-card p-3" open={undefined}>
          <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-2 font-medium">
            <CircleAlertIcon className="size-5 shrink-0" aria-hidden />
            <span>
              {copy.title} ({current.counts.total})
            </span>
            <span className="text-muted-foreground text-sm">
              {copy.input}: {current.counts.input} · {copy.service}:{" "}
              {current.counts.service}
            </span>
          </summary>
          <div className="space-y-3 pt-3">
            <Link
              className="inline-flex min-h-11 items-center text-link underline"
              to={`${basePath}/needs-attention`}
            >
              {copy.title}
            </Link>
            <PatientActionList actions={current} />
          </div>
        </details>
      )}
      {Panel && <Panel patientId={actions.patientId} />}
    </>
  );
}
