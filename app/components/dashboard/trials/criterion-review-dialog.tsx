import { useEffect, useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { formatTranslation } from "~/lib/i18n/format";
import type {
  AssessmentPresentation,
  CandidatePresentation,
  CriterionFinding,
  FindingState,
} from "~/lib/trial-candidate-assessment/contracts";
import { V4_COPY } from "./trial-results-copy";
export type ClinicalReviewValues = {
  reason: string;
  replacementState?: FindingState;
  priorEventId?: string;
  replacementKind?: string;
  replacementValue?: string;
};

export function StructuredClinicalReviewDialog({
  open,
  title,
  correctionKind,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  title: string;
  correctionKind: "none" | "criterion" | "evidence";
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ClinicalReviewValues) => void;
}) {
  const [reason, setReason] = useState("");
  const [replacementState, setReplacementState] =
    useState<FindingState>("unknown");
  const [replacementKind, setReplacementKind] = useState("");
  const [replacementValue, setReplacementValue] = useState("");
  const [showError, setShowError] = useState(false);
  useEffect(() => {
    if (!open) return;
    setReason("");
    setReplacementState("unknown");
    setReplacementKind("");
    setReplacementValue("");
    setShowError(false);
  }, [open]);
  const submit = () => {
    const valid =
      reason.trim().length > 0 &&
      (correctionKind !== "evidence" ||
        (replacementKind.trim().length > 0 &&
          replacementValue.trim().length > 0));
    if (!valid) {
      setShowError(true);
      return;
    }
    onSubmit({
      reason: reason.trim(),
      ...(correctionKind === "criterion" ? { replacementState } : {}),
      ...(correctionKind === "evidence"
        ? {
            replacementKind: replacementKind.trim(),
            replacementValue: replacementValue.trim(),
          }
        : {}),
    });
    onOpenChange(false);
  };
  if (!open) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{V4_COPY.confirmReason}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="clinical-review-reason">
              {V4_COPY.reasonLabel}
            </Label>
            <Input
              id="clinical-review-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              autoFocus
            />
          </div>
          {correctionKind === "criterion" ? (
            <div className="space-y-2">
              <Label htmlFor="clinical-review-state">
                {V4_COPY.replacementStateLabel}
              </Label>
              <select
                id="clinical-review-state"
                value={replacementState}
                onChange={(event) =>
                  setReplacementState(event.target.value as FindingState)
                }
                className="min-h-11 w-full rounded-md border bg-background px-3"
              >
                {/* i18n-scan-ignore-next-line -- governed criterion enum */}
                <option value="met">met</option>
                <option value="not_met">not_met</option>
                {/* i18n-scan-ignore-next-line -- governed criterion enum */}
                <option value="unknown">unknown</option>
              </select>
            </div>
          ) : null}
          {correctionKind === "evidence" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="clinical-review-kind">
                  {V4_COPY.replacementKindLabel}
                </Label>
                <Input
                  id="clinical-review-kind"
                  value={replacementKind}
                  onChange={(event) => setReplacementKind(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clinical-review-value">
                  {V4_COPY.replacementValueLabel}
                </Label>
                <Input
                  id="clinical-review-value"
                  value={replacementValue}
                  onChange={(event) => setReplacementValue(event.target.value)}
                />
              </div>
            </>
          ) : null}
          {showError ? (
            <p className="text-destructive text-sm" role="alert">
              {V4_COPY.required}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{V4_COPY.cancel}</Button>
          </DialogClose>
          <Button onClick={submit}>{V4_COPY.submit}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export type CriterionReviewDraft = {
  finding: CriterionFinding | null;
  decision: "confirm" | "reject" | "correct";
} | null;
export function CriterionReviewDialog({
  draft,
  candidate,
  presentation,
  onClose,
  onStatus,
}: {
  draft: CriterionReviewDraft;
  candidate: CandidatePresentation;
  presentation: AssessmentPresentation;
  onClose: () => void;
  onStatus: (status: string) => void;
}) {
  async function submitCriterionReview(
    exceptions: Array<{
      criterionId: string;
      decision: "reject" | "correct";
      reason: string;
      replacementState?: FindingState;
      priorEventId?: string;
    }>,
    reason: string,
  ) {
    const registry = presentation.sensitiveEvidence?.registryVersions.find(
      (version) => version.id === candidate.registryVersionId,
    );
    const patientManifestDigest =
      presentation.sensitiveEvidence?.patientManifestDigest;
    if (!registry || !patientManifestDigest) return;
    onStatus("saving");
    try {
      const response = await fetch(
        `/api/patients/${encodeURIComponent(presentation.patientId)}/trial-candidate-assessments/${encodeURIComponent(presentation.assessmentId)}/criterion-reviews`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({
            candidateId: candidate.id,
            reason,
            registryDigest: registry.payloadDigest,
            patientManifestDigest,
            exceptions,
            criterionIds: exceptions.length
              ? exceptions.map((item) => item.criterionId)
              : undefined,
          }),
        },
      );
      onStatus(response.ok ? "saved" : "failed");
    } catch {
      onStatus("failed");
    }
  }

  return (
    <StructuredClinicalReviewDialog
      open={draft !== null}
      title={
        draft?.decision === "confirm"
          ? V4_COPY.confirmReason
          : formatTranslation(V4_COPY.exceptionReasonTemplate, {
              decision: draft?.decision ?? "review",
            })
      }
      correctionKind={draft?.decision === "correct" ? "criterion" : "none"}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onSubmit={(values) => {
        if (!draft) return;
        if (!draft.finding || draft.decision === "confirm") {
          void submitCriterionReview([], values.reason);
          return;
        }
        void submitCriterionReview(
          [
            {
              criterionId: draft.finding.criterionId,
              decision: draft.decision,
              reason: values.reason,
              ...(draft.decision === "correct"
                ? {
                    replacementState: values.replacementState,
                    priorEventId: values.priorEventId,
                  }
                : {}),
            },
          ],
          values.reason,
        );
      }}
    />
  );
}
