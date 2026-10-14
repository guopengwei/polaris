const MIN_PARALLEL_DOCUMENT_UPLOADS = 2;
const MAX_PARALLEL_DOCUMENT_UPLOADS = 3;
export function getAdaptiveUploadConcurrency(): number {
  if (typeof navigator === "undefined") {
    return MIN_PARALLEL_DOCUMENT_UPLOADS;
  }

  const connection = (
    navigator as Navigator & {
      connection?: {
        downlink?: number;
        effectiveType?: string;
        saveData?: boolean;
      };
    }
  ).connection;
  const constrainedConnection =
    connection?.saveData === true ||
    connection?.effectiveType === "slow-2g" ||
    connection?.effectiveType === "2g" ||
    connection?.effectiveType === "3g" ||
    (typeof connection?.downlink === "number" && connection.downlink < 2);

  return constrainedConnection
    ? MIN_PARALLEL_DOCUMENT_UPLOADS
    : MAX_PARALLEL_DOCUMENT_UPLOADS;
}
