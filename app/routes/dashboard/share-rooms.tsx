import { formatDistanceToNowStrict, parseISO } from "date-fns";
import {
  LockIcon,
  MailPlusIcon,
  ShieldIcon,
  UserCheck2Icon,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import {
  data,
  redirect,
  useFetcher,
  useRevalidator,
  useRouteLoaderData,
} from "react-router";
import { toast } from "sonner";

import { WorkspaceActionCard } from "~/components/patient/workspace/workspace-action-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Checkbox } from "~/components/ui/checkbox";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Separator } from "~/components/ui/separator";
import { isPatientRole } from "~/lib/constants/roles";
import {
  getShareRooms,
  inviteShareRoomMember,
  type ShareRoom,
  type ShareRoomRole,
  updateShareRoomMemberStatus,
} from "~/lib/services/share-rooms.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";

export const middleware = [requireAuth];

type DashboardLayoutLoaderData = {
  profile?: {
    preferredName: string | null;
  } | null;
};

type LoaderData = {
  rooms: ShareRoom[];
  patient: {
    name: string | null;
  };
};

const LAYOUT_ROUTE_ID = "routes/dashboard/layout";
const SHARE_ROOMS_ROUTE = "/dashboard/share-rooms" as const;

export const meta: MetaFunction = () => [{ title: "Share rooms" }];

export const handle = {
  breadcrumb: () => ({
    label: "Share rooms",
    to: SHARE_ROOMS_ROUTE,
  }),
};

export async function loader(_: LoaderFunctionArgs) {
  const { user } = requireUser();
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const rooms = await getShareRooms(user.id);

  return data<LoaderData>({
    rooms,
    patient: {
      name: user.name ?? null,
    },
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const { user } = requireUser();
  if (!isPatientRole(user.role)) {
    throw redirect("/dashboard/caregiver");
  }
  const formData = await request.formData();
  const intent = formData.get("_intent");

  if (intent === "invite-member") {
    const role = formData.get("role");
    const email = formData.get("email");
    const rawName = formData.get("name");
    const rawRelationship = formData.get("relationship");
    const name =
      typeof rawName === "string" && rawName.trim().length > 0
        ? rawName.trim()
        : undefined;
    const relationship =
      typeof rawRelationship === "string" && rawRelationship.trim().length > 0
        ? rawRelationship.trim()
        : undefined;

    if (typeof role !== "string" || typeof email !== "string") {
      return data({ error: "Role and email are required." }, { status: 400 });
    }

    try {
      await inviteShareRoomMember({
        patientId: user.id,
        actorId: user.id,
        email,
        name,
        relationship,
        role: role as ShareRoomRole,
      });
      return data({ status: "success" });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to send invitation.";
      return data({ status: "error", error: message }, { status: 400 });
    }
  }

  if (intent === "update-status") {
    const memberId = formData.get("memberId");
    const status = formData.get("status");
    if (typeof memberId !== "string" || typeof status !== "string") {
      return data({ error: "Invalid request." }, { status: 400 });
    }
    await updateShareRoomMemberStatus({
      memberId,
      status: status === "revoked" ? "revoked" : "active",
    });
    return data({ status: "success" });
  }

  return data({ error: "Unsupported action." }, { status: 400 });
}

export default function ShareRoomsRoute({
  loaderData,
}: {
  loaderData: LoaderData;
}) {
  const { rooms, patient } = loaderData;
  const layoutData =
    useRouteLoaderData<DashboardLayoutLoaderData>(LAYOUT_ROUTE_ID) ?? null;
  const preferredName =
    layoutData?.profile?.preferredName ?? patient.name ?? "there";
  const inviteFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const statusFetcher = useFetcher<{
    status?: "success" | "error";
    error?: string;
  }>();
  const revalidator = useRevalidator();
  const inviteFormRef = useRef<HTMLFormElement>(null);
  const [selectedRoomId, setSelectedRoomId] =
    useState<ShareRoomRole>("caregiver");
  const [liveMessage, setLiveMessage] = useState<string | null>(null);
  const emailInputId = useId();
  const nameInputId = useId();
  const relationshipInputId = useId();
  const detailsPanelBaseId = useId();

  useEffect(() => {
    if (inviteFetcher.state !== "idle" || !inviteFetcher.data) return;
    if (inviteFetcher.data.status === "success") {
      toast.success("Invitation sent");
      inviteFormRef.current?.reset();
      revalidator.revalidate();
      setLiveMessage("Invitation sent.");
    } else if (inviteFetcher.data.error) {
      toast.error(inviteFetcher.data.error);
      setLiveMessage(inviteFetcher.data.error);
    }
  }, [inviteFetcher.data, inviteFetcher.state, revalidator]);

  useEffect(() => {
    if (statusFetcher.state !== "idle" || !statusFetcher.data) return;
    if (statusFetcher.data.status === "success") {
      toast.success("Access updated");
      revalidator.revalidate();
      setLiveMessage("Share room access updated.");
    } else if (statusFetcher.data.error) {
      toast.error(statusFetcher.data.error);
      setLiveMessage(statusFetcher.data.error);
    }
  }, [revalidator, statusFetcher.data, statusFetcher.state]);

  const selectedRoom = useMemo(
    () => rooms.find((room) => room.id === selectedRoomId) ?? rooms[0] ?? null,
    [rooms, selectedRoomId],
  );
  const detailsPanelId = selectedRoom
    ? `${detailsPanelBaseId}-${selectedRoom.id}`
    : `${detailsPanelBaseId}-none`;

  if (!rooms.length) {
    return (
      <div className="flex flex-col gap-6">
        <WorkspaceActionCard
          title="No share rooms available"
          description="Once you add support team members, secure rooms will appear here for quick sharing."
          icon={<ShieldIcon className="size-5" aria-hidden />}
          cta={{
            label: "Invite support team members",
            to: "/settings/connections",
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div aria-live="assertive" className="sr-only">
        {liveMessage}
      </div>
      <Card className="border-primary/40 bg-primary/5">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-xl">
            <ShieldIcon className="size-5 text-primary" aria-hidden />
            Secure share rooms
          </CardTitle>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {preferredName}, keep your support team aligned without oversharing.
            Toggle rooms, invite new members, and revoke access instantly.
          </p>
        </CardHeader>
        <CardContent
          className="grid gap-3 md:grid-cols-3"
          role="group"
          aria-label="Share room selection"
        >
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              onClick={() => setSelectedRoomId(room.id)}
              className={`rounded-xl border p-4 text-left transition hover:border-primary/40 ${selectedRoom?.id === room.id ? "border-primary bg-primary/5" : "border-border/60 bg-background"}`}
              aria-pressed={selectedRoom?.id === room.id}
              aria-controls={detailsPanelId}
              aria-describedby={`${room.id}-summary`}
            >
              <p className="font-semibold text-foreground text-sm">
                {room.label}
              </p>
              <p
                id={`${room.id}-summary`}
                className="text-muted-foreground text-xs leading-relaxed"
              >
                {room.description}
              </p>
              <Badge variant="outline" className="mt-2 capitalize">
                {room.members.length} member
                {room.members.length === 1 ? "" : "s"}
              </Badge>
            </button>
          ))}
        </CardContent>
      </Card>

      {selectedRoom ? (
        <div
          className="grid gap-6 lg:grid-cols-[320px,1fr]"
          id={detailsPanelId}
        >
          <Card className="border-border/70 bg-background">
            <CardHeader className="space-y-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <MailPlusIcon className="size-5 text-primary" aria-hidden />
                Invite to {selectedRoom.label}
              </CardTitle>
              <p className="text-muted-foreground text-sm">
                Invitations email a magic link that expires after 72 hours. You
                control access the entire time.
              </p>
            </CardHeader>
            <CardContent>
              <inviteFetcher.Form
                method="post"
                ref={inviteFormRef}
                className="space-y-4"
              >
                <input type="hidden" name="_intent" value="invite-member" />
                <input type="hidden" name="role" value={selectedRoom.id} />
                <div className="space-y-2">
                  <Label htmlFor={emailInputId}>Email</Label>
                  <Input
                    id={emailInputId}
                    name="email"
                    type="email"
                    placeholder="support@example.com"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={nameInputId}>Name (optional)</Label>
                  <Input id={nameInputId} name="name" placeholder="Name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={relationshipInputId}>Relationship</Label>
                  <Input
                    id={relationshipInputId}
                    name="relationship"
                    placeholder="Mom, oncologist, researcher…"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-muted-foreground text-xs">
                    <Checkbox
                      defaultChecked
                      disabled
                      className="pointer-events-none"
                    />
                    Invitations include the current share policy.
                  </Label>
                </div>
                <Button type="submit" disabled={inviteFetcher.state !== "idle"}>
                  Send invitation
                </Button>
              </inviteFetcher.Form>
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-background">
            <CardHeader className="flex flex-col gap-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <UserCheck2Icon className="size-5 text-primary" aria-hidden />
                {selectedRoom.label} members
              </CardTitle>
              <p className="text-muted-foreground text-sm">
                Manage access without sending new data. Switching status takes
                effect immediately.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedRoom.members.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No invites yet. Add someone above to get started.
                </p>
              ) : (
                selectedRoom.members.map((member) => (
                  <div
                    key={member.id}
                    className="rounded-xl border border-border/60 bg-muted/20 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground text-sm">
                          {member.name ?? member.email}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {member.email}
                        </p>
                        {member.relationship ? (
                          <p className="text-muted-foreground text-xs">
                            {member.relationship}
                          </p>
                        ) : null}
                      </div>
                      <Badge variant="outline" className="capitalize">
                        {member.status}
                      </Badge>
                    </div>
                    <Separator className="my-3" />
                    <div className="flex flex-wrap items-center gap-3 text-muted-foreground text-xs">
                      <span>Invited {formatRelative(member.invitedAt)}</span>
                      {member.respondedAt ? (
                        <span>Joined {formatRelative(member.respondedAt)}</span>
                      ) : null}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <statusFetcher.Form method="post">
                        <input
                          type="hidden"
                          name="_intent"
                          value="update-status"
                        />
                        <input
                          type="hidden"
                          name="memberId"
                          value={member.id}
                        />
                        <input
                          type="hidden"
                          name="status"
                          value={
                            member.status === "revoked" ? "active" : "revoked"
                          }
                        />
                        <Button variant="outline" size="sm">
                          {member.status === "revoked"
                            ? "Restore access"
                            : "Revoke access"}
                        </Button>
                      </statusFetcher.Form>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card className="border-border/70 bg-muted/10">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <LockIcon className="size-5 text-primary" aria-hidden />
            Privacy reminders
          </CardTitle>
          <p className="text-muted-foreground text-sm">
            Share rooms inherit your patient rights. Use them confidently.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <TipCard
            title="Granular control"
            description="Add support team members to shared rooms only. Support staff never see your private notes unless you invite them."
          />
          <TipCard
            title="Immutable history"
            description="Every invite and revoke is logged so you can reference it or export it for care compliance."
          />
          <TipCard
            title="Assistant-ready"
            description="Use the assistant to summarize rooms, draft invitations, or remind members about new documents."
          />
        </CardContent>
      </Card>
    </div>
  );
}

function TipCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border/60 bg-background p-4 shadow-sm">
      <p className="font-semibold text-foreground text-sm">{title}</p>
      <p className="text-muted-foreground text-sm leading-relaxed">
        {description}
      </p>
    </div>
  );
}

function formatRelative(date: string | null) {
  if (!date) return "pending";
  try {
    return formatDistanceToNowStrict(parseISO(date), { addSuffix: true });
  } catch {
    return date;
  }
}
