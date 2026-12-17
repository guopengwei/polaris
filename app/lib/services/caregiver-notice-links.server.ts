import { supportRoutes } from "~/lib/routes";

export function caregiverNoticeOrigin(configuredOrigin: string | undefined) {
  const origin = new URL(configuredOrigin ?? "");
  if (origin.protocol !== "https:" || origin.username || origin.password)
    throw new Error("invitation_origin_unavailable");
  return origin.origin;
}

export function invitationInbox(configuredOrigin: string | undefined) {
  return caregiverNoticeOrigin(configuredOrigin) + supportRoutes.patients();
}
