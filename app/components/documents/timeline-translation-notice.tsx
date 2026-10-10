import { useTranslations } from "~/lib/i18n/context";

export function TimelineTranslationNotice({
  translated,
}: {
  translated: boolean;
}) {
  const copy = useTranslations().supportWorkspace.guidelines.languageToggle;
  return translated ? (
    <p className="text-muted-foreground text-sm" role="note">
      {copy.automatedNotice}
    </p>
  ) : null;
}
