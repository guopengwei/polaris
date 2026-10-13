import { getR2Binding } from "@workers/shared/bindings";
import { avatarOwnerId, ownedAvatarKey } from "~/lib/auth/avatar-key";
import {
  isAdminRole,
  isCaregiverRole,
  isPatientRole,
} from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { hasCaregiverAccess } from "~/lib/services/caregiver-access.server";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/images";

export const loader = async ({
  params,
  request,
  context,
}: Route.LoaderArgs) => {
  const { user } = await requireUser(request);
  const key = params["*"];
  if (!key || key.includes("..") || key.startsWith("/") || key === "") {
    return new Response(null, { status: 400 });
  }

  const r2 = getR2Binding(context.cloudflare.env);

  if (key.startsWith("user-avatar/")) {
    const ownerId = avatarOwnerId(key);
    if (!ownerId) return new Response(null, { status: 404 });
    const owner = await db.query.user.findFirst({
      where: (fields, { eq }) => eq(fields.id, ownerId),
      columns: { id: true, role: true, image: true, banned: true },
    });
    if (
      !owner ||
      owner.banned ||
      ownedAvatarKey(owner.id, owner.image) !== key
    ) {
      return new Response(null, { status: 404 });
    }

    let canRead = owner.id === user.id || isAdminRole(user.role);
    if (!canRead && isCaregiverRole(user.role) && isPatientRole(owner.role)) {
      canRead = await hasCaregiverAccess({
        caregiverId: user.id,
        patientId: owner.id,
      });
    }
    if (!canRead && isPatientRole(user.role) && isCaregiverRole(owner.role)) {
      canRead = await hasCaregiverAccess({
        caregiverId: owner.id,
        patientId: user.id,
      });
    }
    if (!canRead) {
      return new Response(null, { status: 404 });
    }

    const object = await r2.get(key);
    if (!object) {
      return new Response(null, { status: 404 });
    }
    return new Response(object.body, {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "Content-Type":
          object.httpMetadata?.contentType ?? "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // For document-backed objects, resolve the record and enforce per-patient access.
  const record = await db.query.documents.findFirst({
    where: (fields, { eq }) => eq(fields.storageKey, key),
  });
  if (!record) {
    // Do not leak whether an arbitrary key exists in storage
    return new Response(null, { status: 404 });
  }

  try {
    await assertPatientCapability(user.id, record.patientId, "document.read");
  } catch {
    // Do not leak whether a key exists when access is denied.
    return new Response(null, { status: 404 });
  }

  const object = await r2.get(record.storageKey);
  if (!object) {
    return new Response(null, { status: 404 });
  }

  const blob = await object.blob();
  return new Response(blob.stream(), {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "Content-Type":
        object.httpMetadata?.contentType ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    },
  });
};
