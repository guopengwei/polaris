import { CheckIcon, MinusIcon } from "lucide-react";

import { SettingsLayout } from "~/components/settings/settings-layout";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { Switch } from "~/components/ui/switch";
import {
  type ColorScheme,
  ColorSchemeSchema,
  useColorScheme,
  useSetColorScheme,
} from "~/lib/color-scheme/components";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import { useSetTextSize, useTextSize } from "~/lib/text-size/components";
import type { Route } from "./+types/appearance";

const THEME_PREVIEWS: Record<
  ColorScheme,
  { container: string; card: string; pill: string; accent: string }
> = {
  light: {
    container: "bg-gradient-to-br from-white via-slate-50 to-slate-100",
    card: "bg-white/80 border border-slate-200/80",
    pill: "bg-slate-200/90",
    accent: "bg-primary/80 text-white",
  },
  dark: {
    container: "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900",
    card: "bg-slate-900/80 border border-slate-800",
    pill: "bg-slate-700",
    accent: "bg-white/10 text-white",
  },
  system: {
    container:
      "bg-gradient-to-br from-slate-900 via-indigo-900/60 to-slate-100 text-slate-900",
    card: "bg-white/80 border border-slate-200/60",
    pill: "bg-indigo-500/20",
    accent: "bg-indigo-600/80 text-white",
  },
};

export const meta: Route.MetaFunction = ({ matches }) => {
  const title =
    getMetaDictionary(matches).dashboard.settings.pages.appearance.title;
  return [{ title: `${title} - ${AppInfo.name}` }];
};

export default function AppearanceRoute() {
  const setColorScheme = useSetColorScheme();
  const colorScheme = useColorScheme();
  const setTextSize = useSetTextSize();
  const textSize = useTextSize();
  const translations = useTranslations();
  const t = translations.dashboard.settings.pages.appearance;
  const themeLabels: Record<ColorScheme, string> = {
    light: translations.common.colorSchemeToggle.lightTheme,
    dark: translations.common.colorSchemeToggle.darkTheme,
    system: translations.common.colorSchemeToggle.systemTheme,
  };

  return (
    <SettingsLayout title={t.title} description={t.description}>
      <div className="px-4 py-6 sm:px-6">
        <RadioGroup
          className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5"
          name="colorScheme"
          value={colorScheme}
          defaultValue={colorScheme}
          onValueChange={(value: ColorScheme) => setColorScheme(value)}
        >
          {ColorSchemeSchema.shape.colorScheme.options.map((value) => (
            <label key={value} htmlFor={value} className="relative">
              <RadioGroupItem
                id={value}
                value={value}
                className="peer sr-only"
              />
              <div
                aria-hidden
                className={`relative h-40 w-full cursor-pointer overflow-hidden rounded-xl border border-input shadow-xs outline-none transition-[color,box-shadow,border-color] duration-200 peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 peer-data-disabled:cursor-not-allowed peer-data-[state=checked]:border-primary/70 peer-data-[state=checked]:bg-accent peer-data-disabled:opacity-50 ${THEME_PREVIEWS[value].container}`}
              >
                <div className="flex h-full flex-col gap-3 p-4 text-muted-foreground text-xs">
                  <div
                    className={`h-3 w-16 rounded-full ${THEME_PREVIEWS[value].pill}`}
                  />
                  <div
                    className={`h-6 w-4/5 rounded-md ${THEME_PREVIEWS[value].card}`}
                  />
                  <div className="mt-auto flex gap-2">
                    <div
                      className={`h-8 flex-1 rounded-md ${THEME_PREVIEWS[value].card}`}
                    />
                    <div
                      className={`h-8 flex-1 rounded-md ${THEME_PREVIEWS[value].accent}`}
                    />
                  </div>
                </div>
              </div>
              <span className="group mt-2 inline-flex min-h-10 items-center gap-1 rounded-full border border-border/60 bg-background px-3 peer-data-[state=unchecked]:text-muted-foreground/70">
                <CheckIcon
                  size={16}
                  className="group-peer-data-[state=unchecked]:hidden"
                  aria-hidden="true"
                />
                <MinusIcon
                  size={16}
                  className="group-peer-data-[state=checked]:hidden"
                  aria-hidden="true"
                />
                <span className="font-medium text-xs">
                  {themeLabels[value]}
                </span>
              </span>
            </label>
          ))}
        </RadioGroup>
      </div>

      <div className="border-border/60 border-t px-4 py-6 sm:px-6">
        <div className="rounded-xl border border-border/60 bg-background/70 p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-medium">{t.largeText.title}</p>
              <p className="text-muted-foreground text-sm">
                {t.largeText.description}
              </p>
            </div>
            <Switch
              checked={textSize === "large"}
              onCheckedChange={(checked) =>
                setTextSize(checked ? "large" : "default")
              }
              aria-label={t.largeText.title}
            />
          </div>
        </div>
      </div>
    </SettingsLayout>
  );
}
