import { CircleAlertIcon } from "lucide-react";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { Link, useFetcher, useLocation, useRevalidator } from "react-router";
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
  const polling = useFetcher<PatientActions>();
  const load = polling.load;
  const { revalidate } = useRevalidator();
  const handledSignature = useRef(actions.signature);
  useEffect(() => {
    if (polling.data && polling.data.signature !== handledSignature.current) {
      handledSignature.current = polling.data.signature;
      revalidate();
    }
  }, [polling.data, revalidate]);
  useEffect(() => {
    if (!actions.counts.total) return;
    const timer = setInterval(
      () =>
        load(
          `/api/patients/${encodeURIComponent(actions.patientId)}/actions?returnTo=${returnTo}`,
        ),
      15000,
    );
    return () => clearInterval(timer);
  }, [actions.counts.total, actions.patientId, load, returnTo]);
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
