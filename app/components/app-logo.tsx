import { PolarisIcon, PolarisWordmark } from "~/components/icons";
import { cn } from "~/lib/utils";

interface AppLogoProps {
  compact?: boolean;
}

export function AppLogo({ compact = false }: AppLogoProps) {
  // compact prop is retained for potential legacy/mobile usages,
  // but sidebar collapsing is handled via group-data attributes.
  return (
    <div className={cn("flex items-center gap-3", compact && "gap-2")}>
      {/* Icon: Visible ONLY when sidebar is collapsed (icon mode) */}
      <PolarisIcon
        className={cn(
          "hidden size-8",
          "group-data-[collapsible=icon]:block",
          compact && "block size-7 sm:hidden", // On mobile compact, show icon
        )}
      />

      {/* Wordmark: Visible by default, HIDDEN when sidebar is collapsed */}
      <PolarisWordmark
        className={cn(
          "block h-8 w-auto",
          "group-data-[collapsible=icon]:hidden",
          compact && "hidden sm:block", // On mobile compact, hide wordmark (show icon instead)
        )}
      />
    </div>
  );
}
