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
    <div className="flex min-h-svh flex-col bg-gradient-to-b from-background via-background to-muted/20 pb-safe">
      <header className="sticky top-0 z-app-header pt-safe">
        <div className="mx-auto w-full max-w-md px-4 py-3 sm:py-4 md:max-w-lg">
          <div className="flex items-center justify-between rounded-2xl border border-border/60 bg-background/95 px-3 py-2.5 shadow-sm backdrop-blur-sm">
            <Button variant="ghost" size="sm" asChild className="min-h-11 px-3">
              <Link
                to="/"
                className="flex items-center gap-2"
                aria-label={common.home}
              >
                <ArrowLeftIcon className="size-4" aria-hidden />
                <span className="hidden sm:inline">{common.home}</span>
              </Link>
            </Button>
            <div className="flex items-center gap-2">
              <ColorSchemeToggle className="size-10 sm:size-9" />
              <LanguageSwitcher size="sm" />
            </div>
          </div>
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center sm:py-12">
        <div className="mx-auto w-full max-w-md md:max-w-lg">
          <div className="rounded-3xl border border-border/60 bg-background/90 p-6 shadow-sm backdrop-blur-sm sm:p-8">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col items-center gap-1 text-center">
                <h1 className="font-semibold text-xl sm:text-2xl">{title}</h1>
                <p className="text-balance text-muted-foreground text-sm sm:text-base">
                  {description}
                </p>
              </div>
              {children}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
