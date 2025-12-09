import { GlobeIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useFetcher, useLocation, useRevalidator } from "react-router";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useScrollToTopOnOpen } from "~/lib/hooks/use-scroll-to-top-on-open";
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
  const revalidator = useRevalidator();
  const { language } = useI18n();
  const { common } = useTranslations();
  const [pendingLanguage, setPendingLanguage] = useState<string | null>(null);
  const requestedLanguageRef = useRef<string | null>(null);
  const revalidationScheduledRef = useRef(false);
  const scrollToTopOnOpen = useScrollToTopOnOpen();

  const handleChange = (value: string) => {
    if (value === language) {
      setPendingLanguage(null);
      requestedLanguageRef.current = null;
      revalidationScheduledRef.current = false;
      return;
    }

    setPendingLanguage(value);
    requestedLanguageRef.current = value;
    revalidationScheduledRef.current = false;
    const formData = new FormData();
    formData.append("language", value);
    formData.append(
      "returnTo",
      `${location.pathname}${location.search}${location.hash}`,
    );
    fetcher.submit(formData, { method: "post", action: "/api/language" });
  };

  useEffect(() => {
    if (
      requestedLanguageRef.current &&
      fetcher.state === "idle" &&
      !revalidationScheduledRef.current
    ) {
      revalidationScheduledRef.current = true;
      revalidator.revalidate();
    }
  }, [fetcher.state, revalidator]);

  useEffect(() => {
    if (
      requestedLanguageRef.current &&
      language === requestedLanguageRef.current
    ) {
      setPendingLanguage(null);
      requestedLanguageRef.current = null;
      revalidationScheduledRef.current = false;
    }
  }, [language]);

  useEffect(() => {
    if (
      requestedLanguageRef.current &&
      revalidationScheduledRef.current &&
      revalidator.state === "idle"
    ) {
      setPendingLanguage(null);
      requestedLanguageRef.current = null;
      revalidationScheduledRef.current = false;
    }
  }, [revalidator.state]);

  const currentValue = pendingLanguage ?? language;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {showLabel ? (
        <span className="text-muted-foreground text-xs">
          {common.languageSwitcher.label}
        </span>
      ) : null}
      <Select
        value={currentValue}
        onValueChange={handleChange}
        onOpenChange={scrollToTopOnOpen}
      >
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
