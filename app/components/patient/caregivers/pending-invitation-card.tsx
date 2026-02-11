import {
  AlertTriangleIcon,
  ClockIcon,
  MoreVerticalIcon,
  SendIcon,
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
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { StatusBadge } from "~/components/ui/status-badge";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import type { CaregiverRelationshipWithUsers } from "~/lib/services/caregiver-access.server";

function getInvitationExpirationStatus(
  expiresAt: Date | null,
  status: string,
): "expired" | "expiring-soon" | "active" | null {
  if (!expiresAt || status !== "pending") return null;

  const msUntilExpiry = expiresAt.getTime() - Date.now();
  if (msUntilExpiry <= 0) return "expired";
  if (msUntilExpiry <= 3 * 24 * 60 * 60 * 1000) return "expiring-soon";
  return "active";
}

export function PendingInvitationCard({
  member,
  resendFetcher,
  revokeFetcher,
  isOptimistic = false,
}: {
  member: CaregiverRelationshipWithUsers;
  resendFetcher: ReturnType<typeof useFetcher>;
  revokeFetcher: ReturnType<typeof useFetcher>;
  isOptimistic?: boolean;
}) {
  const translations = useTranslations();
  const t = translations.dashboard.caregivers;
  const commonT = translations.common;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });

  const isResending =
    resendFetcher.formData?.get("relationshipId") === member.id;
  const isRevoking =
    revokeFetcher.formData?.get("relationshipId") === member.id;

  const memberDisplayName = member.caregiver.name ?? member.caregiver.email;
  const initials = memberDisplayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const expirationStatus = getInvitationExpirationStatus(
    member.invitationExpiresAt,
    member.status,
  );

  const expiresTime = member.invitationExpiresAt
    ? formatRelativeTime(member.invitationExpiresAt)
    : null;

  return (
    <div
      className={`rounded-xl border border-border/60 bg-muted/20 p-4 transition-opacity ${isOptimistic ? "opacity-60" : "opacity-100"}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar className="size-10 border border-border opacity-70 grayscale">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-semibold text-foreground text-sm">
                {member.caregiver.name || member.caregiver.email}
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
          <StatusBadge status={member.status} pulse={isOptimistic}>
            {t.card.status[member.status] ?? member.status}
          </StatusBadge>
          {!isOptimistic && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8">
                  <MoreVerticalIcon className="size-4" />
                  <span className="sr-only">{commonT.actions.more}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <resendFetcher.Form method="post">
                    <input
                      type="hidden"
                      name="_intent"
                      value="resend-invitation"
                    />
                    <input
                      type="hidden"
                      name="relationshipId"
                      value={member.id}
                    />
                    <button type="submit" className="flex w-full items-center">
                      <SendIcon className="mr-2 size-4" />
                      {t.card.actions.resendInvitation}
                    </button>
                  </resendFetcher.Form>
                </DropdownMenuItem>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <DropdownMenuItem
                      onSelect={(e) => e.preventDefault()}
                      className="text-destructive focus:text-destructive"
                    >
                      <Trash2Icon className="mr-2 size-4" />
                      {t.card.actions.cancelInvitation}
                    </DropdownMenuItem>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        {t.card.dialogs.cancelInvitation.title}
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {formatTranslation(
                          t.card.dialogs.cancelInvitation.descriptionTemplate,
                          { name: memberDisplayName },
                        )}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>
                        {t.card.dialogs.cancelInvitation.cancel}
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
                            {t.card.dialogs.cancelInvitation.confirm}
                          </Button>
                        </revokeFetcher.Form>
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {!isOptimistic && expirationStatus === "expired" && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-destructive/60 bg-destructive/10 px-3 py-2">
          <AlertTriangleIcon className="size-4 text-destructive" />
          <p className="font-medium text-destructive text-sm">
            {formatTranslation(t.card.invitationExpiry.expiredTemplate, {
              time: expiresTime ?? "",
            })}
          </p>
        </div>
      )}

      {!isOptimistic && expirationStatus === "expiring-soon" && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/60 bg-amber-50 px-3 py-2 dark:bg-amber-950/30">
          <AlertTriangleIcon className="size-4 text-amber-600 dark:text-amber-500" />
          <p className="font-medium text-amber-800 text-sm dark:text-amber-200">
            {formatTranslation(t.card.invitationExpiry.expiresTemplate, {
              time: expiresTime ?? "",
            })}
          </p>
        </div>
      )}

      {!isOptimistic && expirationStatus === "active" && (
        <div className="mt-3 flex items-center gap-2 text-muted-foreground text-xs">
          <ClockIcon className="size-3.5" />
          <span>
            {formatTranslation(t.card.invitationExpiry.expiresTemplate, {
              time: expiresTime ?? "",
            })}
          </span>
        </div>
      )}

      {isOptimistic && (
        <p className="mt-3 text-muted-foreground text-xs italic">
          {t.card.sendingInvitation}
        </p>
      )}

      {!isOptimistic && (
        <div className="mt-4 flex gap-2">
          <resendFetcher.Form method="post" className="flex-1">
            <input type="hidden" name="_intent" value="resend-invitation" />
            <input type="hidden" name="relationshipId" value={member.id} />
            <Button
              variant="outline"
              size="sm"
              type="submit"
              className="w-full"
              loading={isResending}
              disabled={isResending || isRevoking}
            >
              <SendIcon className="mr-2 size-3.5" />
              {t.card.actions.resendInvitation}
            </Button>
          </resendFetcher.Form>
        </div>
      )}
    </div>
  );
}
