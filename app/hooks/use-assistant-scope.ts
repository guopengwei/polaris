import { useParams } from "react-router";
export function useAssistantScope() {
  const { patientId, proxyPatientId } = useParams();
  return {
    patientId: patientId ?? proxyPatientId,
    basePath: patientId
      ? `/dashboard/support/patients/${patientId}/assistant`
      : proxyPatientId
        ? `/dashboard/managed-patients/${proxyPatientId}/assistant`
        : "/dashboard/assistant",
  };
}
