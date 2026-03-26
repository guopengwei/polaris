import { useEffect, useRef, useState } from "react";
import { useFetcher } from "react-router";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Switch } from "~/components/ui/switch";
import { useTranslations } from "~/lib/i18n/context";
import type { AdminCaregiverActionResponse } from "~/types/admin-caregivers";

interface ProfessionalMembershipToggleProps {
  caregiverId: string;
  initialProfessional: boolean;
  membershipLabel?: string;
  onUpdated: () => void;
  onBusyChange: (caregiverId: string, isBusy: boolean) => void;
}

export function ProfessionalMembershipToggle({
  caregiverId,
  initialProfessional,
  membershipLabel,
  onUpdated,
  onBusyChange,
}: ProfessionalMembershipToggleProps) {
  const t = useTranslations().admin.caregivers;
  const fetcher = useFetcher<AdminCaregiverActionResponse>();
  const [optimisticProfessional, setOptimisticProfessional] =
    useState(initialProfessional);
  const [showRevokeDialog, setShowRevokeDialog] = useState(false);
  const lastDataRef = useRef(fetcher.data);

  useEffect(() => {
    setOptimisticProfessional(initialProfessional);
  }, [initialProfessional]);

  useEffect(() => {
    const isBusy = fetcher.state !== "idle";
    onBusyChange(caregiverId, isBusy);
  }, [fetcher.state, caregiverId, onBusyChange]);

  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data) {
      return;
    }
    if (fetcher.data === lastDataRef.current) {
      return;
    }

    lastDataRef.current = fetcher.data;

    if (fetcher.data.status === "success") {
      toast.success(t.edit.toasts.updated);
      onUpdated();
    } else if (fetcher.data.status === "error") {
      toast.error(t.edit.toasts.updateFailed);
      setOptimisticProfessional(initialProfessional);
    }
  }, [
    fetcher.state,
    fetcher.data,
    initialProfessional,
    onUpdated,
    t.edit.toasts.updated,
    t.edit.toasts.updateFailed,
  ]);

  const submitChange = (nextValue: boolean) => {
    const formData = new FormData();
    formData.append("intent", "admin:caregiver:update");
    formData.append("caregiverId", caregiverId);
    formData.append("isProfessional", String(nextValue));
    fetcher.submit(formData, { method: "post" });
  };

  const handleCheckedChange = (checked: boolean) => {
    if (checked) {
      setOptimisticProfessional(true);
      submitChange(true);
    } else {
      setShowRevokeDialog(true);
    }
  };

  const handleRevokeConfirm = () => {
    setShowRevokeDialog(false);
    setOptimisticProfessional(false);
    submitChange(false);
  };

  const handleRevokeCancel = () => {
    setShowRevokeDialog(false);
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Switch
          checked={optimisticProfessional}
          onCheckedChange={handleCheckedChange}
          disabled={fetcher.state !== "idle"}
          aria-label={membershipLabel}
        />
        {membershipLabel && (
          <span className="font-medium text-sm">{membershipLabel}</span>
        )}
      </div>

      <AlertDialog open={showRevokeDialog} onOpenChange={setShowRevokeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t.table.membershipDialog.title}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t.table.membershipDialog.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleRevokeCancel}>
              {t.table.deleteDialog.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRevokeConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t.table.membershipDialog.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
