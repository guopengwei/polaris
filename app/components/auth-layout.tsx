import { ArrowLeftIcon } from "lucide-react";
import { Link } from "react-router";

import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { Button } from "~/components/ui/button";
import { useTranslations } from "~/lib/i18n/context";

export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  const { common } = useTranslations();

  return (
    <div className="flex min-h-svh w-full items-center justify-center px-4">
      <Button
        variant="ghost"
        size="sm"
        className="fixed top-[calc(env(safe-area-inset-top)+1rem)] left-4"
        asChild
      >
        <Link to="/">
          <ArrowLeftIcon className="size-4" /> {common.home}
        </Link>
      </Button>
      <div className="fixed top-[calc(env(safe-area-inset-top)+1rem)] right-4 flex items-center gap-2">
        <ColorSchemeToggle />
        <LanguageSwitcher size="sm" />
      </div>
      <div className="mx-auto w-full max-w-md md:max-w-lg">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-1 text-center">
            <h1 className="font-semibold text-lg">{title}</h1>
            <p className="text-balance text-muted-foreground text-sm">
              {description}
            </p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
