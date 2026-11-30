import { LaptopIcon, MoonIcon, SunIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  COLOR_SCHEMES,
  useColorScheme,
  useSetColorScheme,
} from "~/lib/color-scheme/components";
import { useScrollToTopOnOpen } from "~/lib/hooks/use-scroll-to-top-on-open";
import { useTranslations } from "~/lib/i18n/context";
import { Button } from "./ui/button";

const THEME_ICONS = {
  light: <SunIcon className="size-4" />,
  dark: <MoonIcon className="size-4" />,
  system: <LaptopIcon className="size-4" />,
} as const;

export function ColorSchemeToggle({ className }: { className?: string }) {
  const dictionary = useTranslations();
  const setColorScheme = useSetColorScheme();
  const colorScheme = useColorScheme();
  const scrollToTopOnOpen = useScrollToTopOnOpen();

  return (
    <DropdownMenu onOpenChange={scrollToTopOnOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={dictionary.common.colorSchemeToggle.toggleLabel}
          className={className}
        >
          {THEME_ICONS[colorScheme] ?? THEME_ICONS.system}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {COLOR_SCHEMES.map((value) => (
          <DropdownMenuItem
            key={value}
            onClick={() => setColorScheme(value)}
            aria-selected={colorScheme === value}
          >
            {THEME_ICONS[value]}
            {
              dictionary.common.colorSchemeToggle[
                `${value}Theme` as "lightTheme"
              ]
            }
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
