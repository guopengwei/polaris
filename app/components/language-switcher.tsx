import { GlobeIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useFetcher, useLocation } from "react-router";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { SUPPORTED_LANGUAGES } from "~/lib/i18n/config";
import { useI18n, useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

interface LanguageSwitcherProps {
  className?: string;
  size?: "sm" | "default";
  showLabel?: boolean;
}

export function LanguageSwitcher({
  className,
  size = "default",
  showLabel = false,
}: LanguageSwitcherProps) {
  const fetcher = useFetcher();
  const location = useLocation();
  const { language } = useI18n();
  const { common } = useTranslations();
  const [pendingLanguage, setPendingLanguage] = useState<string | null>(null);

  useEffect(() => {
    setPendingLanguage(null);
  }, []);

  const handleChange = (value: string) => {
    setPendingLanguage(value);
    const formData = new FormData();
    formData.append("language", value);
    formData.append(
      "returnTo",
      `${location.pathname}${location.search}${location.hash}`,
    );
    fetcher.submit(formData, { method: "post", action: "/api/language" });
  };

  const currentValue = pendingLanguage ?? language;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {showLabel ? (
        <span className="text-muted-foreground text-xs">
          {common.languageSwitcher.label}
        </span>
      ) : null}
      <Select value={currentValue} onValueChange={handleChange}>
        <SelectTrigger
          size={size}
          className="min-w-32 justify-between"
          aria-label={common.languageSwitcher.label}
        >
          <GlobeIcon className="size-4 text-muted-foreground" />
          <SelectValue placeholder={common.languageSwitcher.placeholder} />
        </SelectTrigger>
        <SelectContent>
          {SUPPORTED_LANGUAGES.map((lang) => (
            <SelectItem key={lang.code} value={lang.code}>
              <span className="font-medium">{lang.nativeName}</span>
              <span className="text-muted-foreground text-xs">
                {lang.label}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
