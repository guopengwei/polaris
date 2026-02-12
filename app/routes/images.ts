import { getR2Binding } from "@workers/shared/bindings";
import { db } from "~/lib/database/db.server";
import { assertPatientAccess } from "~/lib/services/patient-access.server";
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

  // Allow avatars for any authenticated user; they're not linked to documents.
  if (key.startsWith("user-avatar/")) {
    const object = await r2.get(key);
    if (!object) {
      return new Response(null, { status: 404 });
    }
    const blob = await object.blob();
    return new Response(blob.stream(), {
      headers: {
        "Content-Type":
          object.httpMetadata?.contentType ?? "application/octet-stream",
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
    await assertPatientAccess(user.id, user.role, record.patientId);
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
      "Content-Type":
        object.httpMetadata?.contentType ?? "application/octet-stream",
    },
  });
};
