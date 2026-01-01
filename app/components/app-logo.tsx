import { PolarisIcon, PolarisWordmark } from "~/components/icons";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

interface AppLogoProps {
  compact?: boolean;
}

export function AppLogo({ compact = false }: AppLogoProps) {
  const dictionary = useTranslations();

  return (
    <div className={cn("flex items-center gap-3", compact && "gap-2")}>
      {compact ? (
        <>
          <PolarisIcon className="block h-7 w-7 sm:hidden dark:hidden" />
          <PolarisWordmark className="hidden h-8 sm:block dark:hidden" />
        </>
      ) : (
        <PolarisWordmark className="block h-8 dark:hidden" />
      )}
      <div className="hidden items-center gap-2 dark:flex">
        <PolarisIcon className="h-8 w-8" />
        <div className={cn("leading-tight", compact && "hidden sm:block")}>
          <span
            className={cn(
              "block font-semibold text-base text-sidebar-foreground",
              compact && "text-sm sm:text-base",
            )}
          >
            {AppInfo.name}
          </span>
          <span
            className={cn(
              "block text-[11px] text-muted-foreground/80 uppercase tracking-wide",
              compact && "hidden sm:block",
            )}
          >
            {dictionary.common.appLogo.tagline}
          </span>
        </div>
      </div>
    </div>
  );
}
