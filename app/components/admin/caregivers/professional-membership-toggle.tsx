import { useState } from "react";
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

interface ProfessionalMembershipToggleProps {
  checked: boolean;
  disabled?: boolean;
  membershipLabel?: string;
  showLabel?: boolean;
  onChange: (nextValue: boolean) => void;
}

export function ProfessionalMembershipToggle({
  checked,
  disabled = false,
  membershipLabel,
  showLabel = false,
  onChange,
}: ProfessionalMembershipToggleProps) {
  const t = useTranslations().admin.caregivers;
  const [showRevokeDialog, setShowRevokeDialog] = useState(false);

  const handleCheckedChange = (checked: boolean) => {
    if (checked) {
      onChange(true);
    } else {
      setShowRevokeDialog(true);
    }
  };

  const handleRevokeConfirm = () => {
    setShowRevokeDialog(false);
    onChange(false);
  };

  const handleRevokeCancel = () => {
    setShowRevokeDialog(false);
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Switch
          checked={checked}
          onCheckedChange={handleCheckedChange}
          disabled={disabled}
          aria-label={membershipLabel}
        />
        {showLabel && membershipLabel && (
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
