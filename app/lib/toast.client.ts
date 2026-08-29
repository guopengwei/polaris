export async function showToast(
  type: "error" | "info" | "success" | "warning",
  message: string,
  options?: Parameters<typeof import("sonner")["toast"]["error"]>[1],
) {
  const { emitToast } = await import("~/components/sonner.client");
  emitToast(type, message, options);
}
