import type * as React from "react";
import { href, Link } from "react-router";
import { AppLogo } from "~/components/app-logo";
import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { LanguageSwitcher } from "~/components/language-switcher";
import { Container } from "~/components/layout/container";
import { Button } from "~/components/ui/button";
import { AppInfo } from "~/lib/config";
import { useTranslations } from "~/lib/i18n/context";

interface StaticPageLayoutProps {
  children: React.ReactNode;
}

export function StaticPageLayout({ children }: StaticPageLayoutProps) {
  const { common, landing } = useTranslations();
  const { footer } = landing;
  const currentYear = new Date().getFullYear().toString();
  const legalText = footer.legal
    .replace("{year}", currentYear)
    .replace("{app}", AppInfo.name);

  return (
    <div className="relative flex min-h-svh flex-col bg-gradient-to-b from-background via-background to-muted/20">
      {/* Header */}
      <header className="sticky top-0 z-app-header border-border/40 border-b bg-background/80 pt-safe backdrop-blur-sm">
        <Container
          maxWidth="7xl"
          className="grid grid-cols-2 items-center gap-x-3 gap-y-2 py-3 sm:flex sm:justify-between sm:gap-3 sm:py-4"
        >
          <Link to="/">
            <AppLogo compact />
          </Link>
          <div className="justify-self-end sm:hidden">
            <Button asChild size="sm">
              <Link to={href("/auth/sign-up")}>
                {common.actions.getStarted}
              </Link>
            </Button>
          </div>
          <div className="col-span-2 flex items-center justify-between gap-2 sm:col-span-1 sm:justify-end sm:gap-3">
            <div className="flex items-center gap-2">
              <ColorSchemeToggle />
              <LanguageSwitcher size="sm" />
            </div>
            <div className="flex items-center gap-2">
              <Button asChild size="sm" variant="ghost">
                <Link to={href("/auth/sign-in")}>{common.actions.signIn}</Link>
              </Button>
              <div className="hidden sm:block">
                <Button asChild size="sm">
                  <Link to={href("/auth/sign-up")}>
                    {common.actions.getStarted}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </header>

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-border/40 border-t bg-background/80 py-12">
        <Container maxWidth="7xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="mb-4">
                <AppLogo />
              </div>
              <p className="text-muted-foreground text-sm">
                {footer.description}
              </p>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-foreground text-sm">
                {footer.product.title}
              </h3>
              <ul className="space-y-2 text-muted-foreground text-sm">
                <li>
                  <Link to="/#patients" className="hover:text-foreground">
                    {footer.product.links.patients}
                  </Link>
                </li>
                <li>
                  <Link to="/#caregivers" className="hover:text-foreground">
                    {footer.product.links.support}
                  </Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-foreground">
                    {footer.product.links.features}
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-foreground">
                    {footer.product.links.pricing}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-foreground text-sm">
                {footer.company.title}
              </h3>
              <ul className="space-y-2 text-muted-foreground text-sm">
                <li>
                  <Link to="/about" className="hover:text-foreground">
                    {footer.company.links.about}
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-foreground">
                    {footer.company.links.privacy}
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-foreground">
                    {footer.company.links.terms}
                  </Link>
                </li>
                <li>
                  <Link to="/security" className="hover:text-foreground">
                    {footer.company.links.security}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="mb-4 font-semibold text-foreground text-sm">
                {footer.support.title}
              </h3>
              <ul className="space-y-2 text-muted-foreground text-sm">
                <li>
                  <Link to="/help" className="hover:text-foreground">
                    {footer.support.links.help}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-foreground">
                    {footer.support.links.contact}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-12 border-border/60 border-t pt-8 text-center text-muted-foreground text-sm">
            <p>{legalText}</p>
          </div>
        </Container>
      </footer>
    </div>
  );
}
