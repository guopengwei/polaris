import { Toaster, toast } from "sonner";

export { Toaster };

export function emitToast(
  type: "error" | "info" | "success" | "warning",
  message: string,
  options?: Parameters<typeof toast.error>[1],
) {
  toast[type](message, options);
}
