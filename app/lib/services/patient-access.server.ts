import { data } from "react-router";

import {
  type PatientWorkspaceCapability,
  recordPatientWorkspaceCapabilityDecision,
  resolvePatientWorkspaceAccessForActor,
} from "~/lib/services/patient-workspace-access.server";

export async function assertPatientCapability(
  userId: string,
  patientId: string,
  capability: PatientWorkspaceCapability,
  forbiddenMessage?: string,
) {
  const access = await resolvePatientWorkspaceAccessForActor(userId, patientId);
  const allowed = access.capabilities[capability];
  recordPatientWorkspaceCapabilityDecision(access, capability, allowed);
  if (allowed) return access;

  throw data({ error: forbiddenMessage ?? "forbidden" }, { status: 403 });
}
