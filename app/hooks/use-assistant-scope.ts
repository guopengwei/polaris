import { useParams } from "react-router";
import {
  managedPatientRoutes,
  patientRoutes,
  supportPatientRoutes,
} from "~/lib/routes";
export function useAssistantScope() {
  const { patientId, proxyPatientId } = useParams();
  return {
    patientId: patientId ?? proxyPatientId,
    basePath: patientId
      ? supportPatientRoutes.assistant(patientId)
      : proxyPatientId
        ? managedPatientRoutes.assistant(proxyPatientId)
        : patientRoutes.assistant(),
  };
}
