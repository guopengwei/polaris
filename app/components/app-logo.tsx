import { PolarisIcon, PolarisWordmark } from "~/components/icons";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";

export function AppLogo() {
  const dictionary = useTranslations();

  return (
    <div className="flex items-center gap-3">
      <PolarisWordmark className="block h-8 dark:hidden" />
      <div className="hidden items-center gap-2 dark:flex">
        <PolarisIcon className="h-8 w-8" />
        <div className="leading-tight">
          <span className="block font-semibold text-base text-sidebar-foreground">
            {AppInfo.name}
          </span>
          <span className="block text-[11px] text-muted-foreground/80 uppercase tracking-wide">
            {dictionary.common.appLogo.tagline}
          </span>
        </div>
      </div>
    </div>
  );
}
