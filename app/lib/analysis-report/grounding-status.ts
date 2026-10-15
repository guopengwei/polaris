/** Legacy output without an evidence audit must not be republished as grounded. */
export function hasAuditedGrounding(
  metadata: string | null | undefined,
): boolean {
  if (!metadata) return false;
  try {
    const value = JSON.parse(metadata) as { groundingStatus?: unknown };
    return (
      value.groundingStatus === "verified" ||
      value.groundingStatus === "partial"
    );
  } catch {
    return false;
  }
}
