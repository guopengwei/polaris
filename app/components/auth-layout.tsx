import { ArrowLeftIcon } from "lucide-react";
import { Link } from "react-router";

import { AppLogo } from "~/components/app-logo";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { Button } from "~/components/ui/button";
import { useTranslations } from "~/lib/i18n/context";

type AuthLayoutProps = {
  title: string;
  description: string;
  children: React.ReactNode;
  presentation?: "default" | "signin" | "signup";
  aside?: React.ReactNode;
  asideLabel?: string;
};

export function AuthLayout({
  title,
  description,
  children,
  presentation = "default",
  aside,
  asideLabel,
}: AuthLayoutProps) {
  const { common } = useTranslations();
  const isSignUp = presentation === "signup";
  const isSignIn = presentation === "signin";
  const isWidePresentation = isSignIn || isSignUp;

  return (
    <div
      className="flex min-h-svh flex-col bg-gradient-to-b from-background via-background to-muted/20 pb-safe"
      data-auth-presentation={presentation}
    >
      <header
        className={
          isWidePresentation
            ? "sticky top-0 z-app-header border-border/70 border-b bg-background/90 pt-safe backdrop-blur-md"
            : "sticky top-0 z-app-header pt-safe"
        }
      >
        <div
          className={
            isWidePresentation
              ? "mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-6 lg:px-8"
              : "mx-auto w-full max-w-md px-4 py-3 sm:py-4 md:max-w-lg"
          }
        >
          <div
            className={
              isWidePresentation
                ? "contents"
                : "flex items-center justify-between rounded-2xl border border-border/60 bg-background px-3 py-2.5 shadow-sm"
            }
          >
            <Button
              variant="ghost"
              size={isWidePresentation ? "icon-lg" : "sm"}
              asChild
              className={
                isWidePresentation ? "w-auto gap-2 px-1" : "min-h-11 px-3"
              }
            >
              <Link
                to="/"
                className="flex items-center gap-2"
                aria-label={common.home}
              >
                <ArrowLeftIcon className="size-4 rtl:rotate-180" aria-hidden />
                {isWidePresentation ? (
                  <AppLogo compact />
                ) : (
                  <span className="hidden sm:inline">{common.home}</span>
                )}
              </Link>
            </Button>
            <div className="flex items-center gap-2">
              <ColorSchemeToggle className="size-11!" />
              <LanguageSwitcher
                size="sm"
                className={
                  isWidePresentation
                    ? "max-[359px]:[&_[data-slot=select-trigger]>span:last-child]:hidden [&_[data-slot=select-trigger]]:h-11! max-[359px]:[&_[data-slot=select-trigger]]:w-11 max-[359px]:[&_[data-slot=select-trigger]]:justify-center max-[359px]:[&_[data-slot=select-trigger]]:px-2 max-[359px]:[&_[data-slot=select-value]]:hidden"
                    : undefined
                }
              />
            </div>
          </div>
        </div>
      </header>
      {isSignUp ? (
        <main
          id="app-main-content"
          tabIndex={-1}
          className="flex flex-1 justify-center px-3 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10"
        >
          <div className="mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[minmax(0,0.82fr)_minmax(32rem,1fr)] lg:items-start lg:gap-12 xl:gap-20">
            {aside ? (
              <aside
                aria-label={asideLabel}
                className="sticky top-26 hidden h-[calc(100svh-8.5rem)] max-h-[52rem] min-h-[42rem] overflow-hidden rounded-[2rem] bg-muted lg:block"
              >
                {aside}
              </aside>
            ) : null}
            <section className="mx-auto w-full max-w-2xl lg:mx-0 lg:max-w-none">
              <div className="flex flex-col gap-6 sm:gap-8">
                <div className="flex max-w-xl flex-col gap-2 text-start">
                  <h1 className="text-balance font-semibold text-2xl tracking-tight sm:text-3xl">
                    {title}
                  </h1>
                  <p className="text-pretty text-base text-muted-foreground leading-relaxed">
                    {description}
                  </p>
                </div>
                {children}
              </div>
            </section>
          </div>
        </main>
      ) : isSignIn ? (
        <main
          id="app-main-content"
          tabIndex={-1}
          className="flex flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12"
        >
          <div className="mx-auto grid w-full max-w-7xl lg:grid-cols-[minmax(0,0.9fr)_minmax(30rem,0.72fr)] lg:items-stretch lg:gap-12 xl:gap-20">
            {aside ? (
              <aside
                aria-label={asideLabel}
                aria-hidden={asideLabel ? undefined : true}
                className="relative hidden min-h-[38rem] overflow-hidden rounded-3xl bg-muted lg:block"
              >
                {aside}
              </aside>
            ) : null}
            <section className="mx-auto flex w-full max-w-md items-center lg:mx-0 lg:max-w-lg">
              <div className="flex w-full flex-col gap-8 py-2 sm:py-6 lg:py-10">
                <div className="flex flex-col gap-3 text-start">
                  <h1 className="text-balance font-semibold text-3xl tracking-tight sm:text-4xl">
                    {title}
                  </h1>
                  <p className="max-w-md text-pretty text-base text-muted-foreground leading-relaxed">
                    {description}
                  </p>
                </div>
                {children}
              </div>
            </section>
          </div>
        </main>
      ) : (
        <main
          id="app-main-content"
          tabIndex={-1}
          className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center sm:py-12"
        >
          <div className="mx-auto w-full max-w-md md:max-w-lg">
            <div className="rounded-3xl border border-border/60 bg-background p-6 shadow-sm sm:p-8">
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
      )}
    </div>
  );
}
