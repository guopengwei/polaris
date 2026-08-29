import { MenuIcon } from "lucide-react";
import type * as React from "react";
import { href, Link } from "react-router";

import { AppLogo } from "~/components/app-logo";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { Container } from "~/components/layout/container";
import { Button } from "~/components/ui/button";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";
import { cn } from "~/lib/utils";

type PublicShellProps = {
  children: React.ReactNode;
  beforeHeader?: React.ReactNode;
  className?: string;
};

const navLinkClassName =
  "inline-flex min-h-11 items-center rounded-lg border-transparent border-b-2 px-2 " +
  "text-muted-foreground text-sm transition-[border-color,color] duration-200 " +
  "hover:border-primary/40 hover:text-foreground focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const footerLinkClassName =
  "inline-flex min-h-11 items-center rounded-lg text-muted-foreground " +
  "transition-colors duration-200 hover:text-foreground focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export function PublicShell({
  children,
  beforeHeader,
  className,
}: PublicShellProps) {
  const { common, landing } = useTranslations();
  const { footer, hero } = landing;
  const legalText = footer.legal
    .replace("{year}", new Date().getFullYear().toString())
    .replace("{app}", AppInfo.name);

  return (
    <div
      className={cn(
        "relative flex min-h-svh flex-col bg-background",
        className,
      )}
    >
      {beforeHeader}
      <header className="sticky top-0 z-app-header border-border/70 border-b bg-background/95 pt-safe backdrop-blur-md">
        <Container
          maxWidth="7xl"
          className="flex min-h-16 items-center justify-between gap-3 py-2"
        >
          <Link
            to="/"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <AppLogo compact />
          </Link>
          <nav
            className="hidden min-w-0 items-center justify-center gap-1 xl:flex"
            aria-label={footer.product.title}
          >
            <PublicNavigationLinks closeMenu={false} />
          </nav>
          <div className="flex min-w-0 items-center justify-end gap-1 sm:gap-2">
            <details className="group relative xl:hidden">
              <summary
                aria-label={footer.product.title}
                className="flex size-11 cursor-pointer list-none items-center justify-center rounded-lg text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden"
              >
                <MenuIcon className="size-5" aria-hidden />
                <span className="sr-only">{footer.product.title}</span>
              </summary>
              <nav
                aria-label={footer.product.title}
                className="fixed inset-x-4 top-[calc(4.75rem+env(safe-area-inset-top))] max-h-[calc(100dvh-5.75rem-env(safe-area-inset-top))] w-auto overflow-y-auto overscroll-contain rounded-2xl border border-border/70 bg-background p-3 shadow-lg sm:start-auto sm:end-4 sm:w-80"
              >
                <div className="grid gap-1">
                  <PublicNavigationLinks closeMenu />
                  <Link
                    to={href("/auth/sign-in")}
                    className={navLinkClassName}
                    onClick={closeNavigationMenu}
                  >
                    {common.actions.signIn}
                  </Link>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-border/70 border-t pt-3 sm:hidden">
                  <ColorSchemeToggle />
                  <LanguageSwitcher size="sm" />
                </div>
              </nav>
            </details>
            <div className="hidden items-center gap-1 sm:flex sm:gap-2">
              <ColorSchemeToggle />
              <LanguageSwitcher size="sm" />
            </div>
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="hidden min-h-11 rounded-lg px-3 lg:inline-flex"
            >
              <Link to={href("/auth/sign-in")}>{common.actions.signIn}</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="min-h-11 rounded-lg px-3 max-[359px]:hidden sm:px-4"
            >
              <Link to={href("/auth/sign-up")}>{hero.primaryCta}</Link>
            </Button>
          </div>
        </Container>
      </header>

      <main id="app-main-content" tabIndex={-1} className="flex-1">
        {children}
      </main>

      <footer className="border-border/70 border-t bg-background py-12 sm:py-16">
        <Container maxWidth="7xl">
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-10 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
            <div className="col-span-2 max-w-sm lg:col-span-1">
              <div className="mb-4">
                <AppLogo />
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {footer.description}
              </p>
            </div>
            <FooterLinkGroup
              title={footer.product.title}
              links={[
                [footer.product.links.patients, "/#patients"],
                [footer.product.links.support, "/#caregivers"],
                [footer.product.links.features, "/features"],
                [footer.product.links.pricing, "/pricing"],
              ]}
            />
            <FooterLinkGroup
              title={footer.company.title}
              links={[
                [footer.company.links.about, "/about"],
                [footer.company.links.privacy, "/privacy"],
                [footer.company.links.terms, "/terms"],
                [footer.company.links.security, "/security"],
              ]}
            />
            <FooterLinkGroup
              title={footer.support.title}
              links={[
                [footer.support.links.help, "/help"],
                [footer.support.links.contact, "/contact"],
              ]}
            />
          </div>
          <div className="mt-12 border-border/70 border-t pt-8 text-muted-foreground text-sm leading-relaxed">
            <p className="max-w-5xl">{legalText}</p>
          </div>
        </Container>
      </footer>
    </div>
  );
}

function PublicNavigationLinks({ closeMenu }: { closeMenu: boolean }) {
  const { landing } = useTranslations();
  const { footer, hero } = landing;
  const onClick = closeMenu ? closeNavigationMenu : undefined;
  return (
    <>
      <Link to="/#patients" className={navLinkClassName} onClick={onClick}>
        {footer.product.links.patients}
      </Link>
      <Link to="/#caregivers" className={navLinkClassName} onClick={onClick}>
        {footer.product.links.support}
      </Link>
      <Link to="/#how-it-works" className={navLinkClassName} onClick={onClick}>
        {hero.secondaryCta}
      </Link>
      <Link to="/features" className={navLinkClassName} onClick={onClick}>
        {footer.product.links.features}
      </Link>
      <Link to="/pricing" className={navLinkClassName} onClick={onClick}>
        {footer.product.links.pricing}
      </Link>
    </>
  );
}

function FooterLinkGroup({
  title,
  links,
}: {
  title: string;
  links: Array<readonly [string, string]>;
}) {
  return (
    <div>
      <h2 className="mb-4 font-semibold text-foreground text-sm">{title}</h2>
      <ul className="space-y-2 text-muted-foreground text-sm">
        {links.map(([label, to]) => (
          <li key={to}>
            <Link to={to} className={footerLinkClassName}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function closeNavigationMenu(event: React.MouseEvent<HTMLAnchorElement>) {
  const destinationHash = event.currentTarget.hash;
  event.currentTarget.closest("details")?.removeAttribute("open");
  if (!destinationHash || window.location.pathname !== "/") return;

  requestAnimationFrame(() => {
    const destination = document.getElementById(destinationHash.slice(1));
    const focusTarget =
      destination?.querySelector<HTMLElement>("h2, h3") ?? destination;
    if (!focusTarget) return;
    focusTarget.tabIndex = -1;
    focusTarget.focus({ preventScroll: true });
    focusTarget.addEventListener(
      "blur",
      () => focusTarget.removeAttribute("tabindex"),
      { once: true },
    );
  });
}
