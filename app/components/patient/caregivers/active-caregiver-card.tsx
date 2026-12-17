import {
  CheckCircleIcon,
  InfoIcon,
  MoreVerticalIcon,
  ShieldAlertIcon,
  Trash2Icon,
} from "lucide-react";
import type { useFetcher } from "react-router";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet";
import { StatusBadge } from "~/components/ui/status-badge";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import type {
  CaregiverAccessLevel,
  CaregiverRelationshipWithUsers,
} from "~/lib/services/caregiver-access.server";

function PermissionItem({
  icon,
  label,
  description,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  disabled?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-3 ${disabled ? "opacity-60" : "opacity-100"}`}
    >
      <div className="mt-0.5">{icon}</div>
      <div className="flex-1">
        <p className="font-medium text-foreground text-sm">{label}</p>
        <p className="text-muted-foreground text-xs">{description}</p>
      </div>
    </div>
  );
}

export function ActiveCaregiverCard({
  member,
  accessFetcher,
  revokeFetcher,
}: {
  member: CaregiverRelationshipWithUsers;
  accessFetcher: ReturnType<typeof useFetcher>;
  revokeFetcher: ReturnType<typeof useFetcher>;
}) {
  const translations = useTranslations();
  const t = translations.dashboard.caregivers;
  const commonT = translations.common;

  const accessForm = accessFetcher.formData;
  const isUpdatingAccess = accessForm?.get("relationshipId") === member.id;
  // Show committed permissions only. A submitted request is not a grant.
  const canEdit = member.accessLevel === "edit";
  const accessLabel = canEdit
    ? t.card.permissionsSheet.levels.manage
    : t.card.permissionsSheet.levels.view;

  const memberDisplayName = member.caregiver.name ?? member.caregiver.email;
  const initials = memberDisplayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handleAccessToggle = (nextLevel: CaregiverAccessLevel) => {
    if (!isUpdatingAccess && nextLevel === member.accessLevel) {
      return;
    }

    accessFetcher.submit(
      {
        _intent: "update-access-level",
        relationshipId: member.id,
        grantRevision: String(member.grantRevision),
        accessLevel: nextLevel,
      },
      { method: "post" },
    );
  };

  return (
    <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="size-10 border border-border">
            <AvatarImage src={member.caregiver.image ?? undefined} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-semibold text-foreground text-sm">
                {member.caregiver.name}
              </p>
              {member.relationship && (
                <Badge
                  variant="outline"
                  className="font-normal text-[10px] uppercase tracking-wider"
                >
                  {member.relationship}
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground text-xs">
              {member.caregiver.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge status={member.status} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8">
                <MoreVerticalIcon className="size-4" />
                <span className="sr-only">{commonT.actions.more}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <DropdownMenuItem
                    onSelect={(e) => e.preventDefault()}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2Icon className="mr-2 size-4" />
                    {t.card.revokeButton}
                  </DropdownMenuItem>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t.card.dialogs.revokeAccess.title}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {formatTranslation(
                        t.card.dialogs.revokeAccess.descriptionTemplate,
                        { name: memberDisplayName },
                      )}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>
                      {t.card.dialogs.revokeAccess.cancel}
                    </AlertDialogCancel>
                    <AlertDialogAction asChild>
                      <revokeFetcher.Form method="post">
                        <input
                          type="hidden"
                          name="_intent"
                          value="revoke-access"
                        />
                        <input
                          type="hidden"
                          name="relationshipId"
                          value={member.id}
                        />
                        <Button variant="destructive" size="sm" type="submit">
                          {t.card.dialogs.revokeAccess.confirm}
                        </Button>
                      </revokeFetcher.Form>
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {member.status === "accepted" && (
        <div className="mt-4 flex items-center justify-between rounded-lg border border-border/60 bg-background px-3 py-2">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-foreground text-sm">
              {canEdit
                ? t.card.access.canEditTitle
                : t.card.access.viewOnlyTitle}
            </p>
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0.5 hover:bg-transparent"
                >
                  <InfoIcon className="size-4 text-muted-foreground hover:text-foreground" />
                  <span className="sr-only">
                    {t.card.permissionsSheet.viewDetailsAria}
                  </span>
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>{t.card.permissionsSheet.title}</SheetTitle>
                  <SheetDescription>
                    {formatTranslation(
                      t.card.permissionsSheet.descriptionTemplate,
                      {
                        name: memberDisplayName,
                        level: accessLabel,
                      },
                    )}
                  </SheetDescription>
                </SheetHeader>
                <div className="mt-6 space-y-6">
                  <div>
                    <h4 className="mb-3 font-semibold text-sm">
                      {t.card.permissionsSheet.whatTheyCanDo}
                    </h4>
                    <div className="space-y-3">
                      <PermissionItem
                        icon={
                          <CheckCircleIcon className="size-5 text-success" />
                        }
                        label={
                          t.card.permissionsSheet.items.viewDocuments.label
                        }
                        description={
                          t.card.permissionsSheet.items.viewDocuments
                            .description
                        }
                      />
                      <PermissionItem
                        icon={
                          member.writes?.documents ? (
                            <CheckCircleIcon className="size-5 text-success" />
                          ) : (
                            <ShieldAlertIcon className="size-5 text-muted-foreground" />
                          )
                        }
                        label={
                          t.card.permissionsSheet.items.uploadDocuments.label
                        }
                        description={
                          t.card.permissionsSheet.items.uploadDocuments
                            .description
                        }
                        disabled={!member.writes?.documents}
                      />
                      <PermissionItem
                        icon={
                          <CheckCircleIcon className="size-5 text-success" />
                        }
                        label={t.card.permissionsSheet.items.readMessages.label}
                        description={
                          t.card.permissionsSheet.items.readMessages.description
                        }
                      />
                      <PermissionItem
                        icon={
                          member.writes?.messages ? (
                            <CheckCircleIcon className="size-5 text-success" />
                          ) : (
                            <ShieldAlertIcon className="size-5 text-muted-foreground" />
                          )
                        }
                        label={t.card.permissionsSheet.items.sendMessages.label}
                        description={
                          t.card.permissionsSheet.items.sendMessages.description
                        }
                        disabled={!member.writes?.messages}
                      />
                      <PermissionItem
                        icon={
                          <CheckCircleIcon className="size-5 text-success" />
                        }
                        label={t.card.permissionsSheet.items.viewTasks.label}
                        description={
                          t.card.permissionsSheet.items.viewTasks.description
                        }
                      />
                      <PermissionItem
                        icon={
                          member.writes?.tasks ? (
                            <CheckCircleIcon className="size-5 text-success" />
                          ) : (
                            <ShieldAlertIcon className="size-5 text-muted-foreground" />
                          )
                        }
                        label={t.card.permissionsSheet.items.manageTasks.label}
                        description={
                          t.card.permissionsSheet.items.manageTasks.description
                        }
                        disabled={!member.writes?.tasks}
                      />
                    </div>
                  </div>
                </div>
                <SheetFooter className="mt-6">
                  <SheetClose asChild>
                    <Button variant="outline">{commonT.actions.close}</Button>
                  </SheetClose>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>

          <div className="flex rounded-md border border-border p-0.5">
            <Button
              variant={!canEdit ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-3 text-xs"
              onClick={() => handleAccessToggle("view")}
              disabled={isUpdatingAccess}
            >
              {t.card.permissionsSheet.levels.view}
            </Button>
            <Button
              variant={canEdit ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-3 text-xs"
              onClick={() => handleAccessToggle("edit")}
              disabled={isUpdatingAccess}
            >
              {t.card.permissionsSheet.levels.manage}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
