import { ShieldIcon, UserCheckIcon, UserXIcon } from "lucide-react";
import type { useFetcher } from "react-router";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import type { ManageAccessRequest } from "~/lib/services/support-patient-access.server";

export function PermissionRequestCard({
  requests,
  fetcher,
}: {
  requests: ManageAccessRequest[];
  fetcher: ReturnType<typeof useFetcher>;
}) {
  const translations = useTranslations();
  const t = translations.dashboard.caregivers;
  const manageT = t.manageRequests;
  const formatRelativeTime = useRelativeTimeFormatter({ numeric: "always" });

  if (requests.length === 0) {
    return null;
  }

  const currentRelationshipId = fetcher.formData?.get("relationshipId") ?? null;
  const currentDecision = fetcher.formData?.get("decision");

  return (
    <Card
      mobilePresentation="card"
      className="overflow-hidden border-border/70 bg-background"
    >
      <CardHeader className="border-border/50 border-b bg-primary/5">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldIcon className="size-5 text-primary" aria-hidden />
            {manageT.title}
          </CardTitle>
          <Badge variant="default" className="rounded-full">
            {requests.length}
          </Badge>
        </div>
        <p className="text-muted-foreground text-sm">{manageT.description}</p>
      </CardHeader>
      <CardContent className="divide-y divide-border/50 p-0">
        {requests.map((request) => {
          const isCurrent = currentRelationshipId === request.relationshipId;
          const isGranting = isCurrent && currentDecision === "approve";
          const isDenying = isCurrent && currentDecision === "deny";

          const memberDisplayName =
            request.caregiverName ?? manageT.caregiverNameFallback;
          const initials = memberDisplayName
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2);

          return (
            <div
              key={request.id}
              className="p-4 transition-colors hover:bg-muted/10"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar className="size-9 border border-border">
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-sm">{memberDisplayName}</p>
                    <p className="text-muted-foreground text-xs">
                      {request.caregiverEmail ?? manageT.emailPending}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-[10px] text-muted-foreground uppercase tracking-wider">
                    {formatTranslation(manageT.requestedTemplate, {
                      time: formatRelativeTime(request.requestedAt),
                    })}
                  </p>
                  <Badge variant="secondary" className="mt-1 font-normal">
                    {manageT.pendingReview}
                  </Badge>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <fetcher.Form method="post" className="flex-1">
                  <input
                    type="hidden"
                    name="_intent"
                    value="respond-manage-request"
                  />
                  <input
                    type="hidden"
                    name="relationshipId"
                    value={request.relationshipId}
                  />
                  <input type="hidden" name="requestId" value={request.id} />
                  <input type="hidden" name="decision" value="approve" />
                  <Button
                    type="submit"
                    size="sm"
                    className="w-full"
                    loading={isGranting}
                    disabled={isGranting || isDenying}
                  >
                    <UserCheckIcon className="mr-2 size-4" />
                    {manageT.actions.grant}
                  </Button>
                </fetcher.Form>
                <fetcher.Form method="post" className="flex-1">
                  <input
                    type="hidden"
                    name="_intent"
                    value="respond-manage-request"
                  />
                  <input
                    type="hidden"
                    name="relationshipId"
                    value={request.relationshipId}
                  />
                  <input type="hidden" name="requestId" value={request.id} />
                  <input type="hidden" name="decision" value="deny" />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    className="w-full text-destructive hover:text-destructive"
                    loading={isDenying}
                    disabled={isGranting || isDenying}
                  >
                    <UserXIcon className="mr-2 size-4" />
                    {manageT.actions.deny}
                  </Button>
                </fetcher.Form>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
