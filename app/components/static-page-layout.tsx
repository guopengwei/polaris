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
  const topNavLinkClassName =
    "rounded-full px-3 py-2 text-muted-foreground text-sm transition-colors " +
    "duration-200 hover:text-foreground focus-visible:outline-none " +
    "focus-visible:ring-2 focus-visible:ring-ring " +
    "focus-visible:ring-offset-2";
  const footerLinkClassName =
    "rounded-sm text-muted-foreground transition-colors duration-200 " +
    "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 " +
    "focus-visible:ring-ring focus-visible:ring-offset-2";

  return (
    <div className="relative flex min-h-svh flex-col bg-gradient-to-b from-background via-background to-muted/20">
      {/* Header */}
      <header className="sticky top-0 z-app-header pt-safe">
        <Container maxWidth="7xl" className="py-3 sm:py-4">
          <div className="grid grid-cols-2 items-center gap-x-3 gap-y-3 rounded-2xl border border-border/60 bg-background/95 px-3 py-3 shadow-sm backdrop-blur-sm sm:px-4 sm:py-3.5 xl:grid-cols-[auto_1fr_auto]">
            <Link
              to="/"
              className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <AppLogo compact />
            </Link>
            <div className="justify-self-end sm:hidden">
              <Button asChild size="sm" className="min-h-11 px-4">
                <Link to={href("/auth/sign-up")}>
                  {common.actions.getStarted}
                </Link>
              </Button>
            </div>
            <nav className="col-span-2 hidden items-center justify-center gap-1 xl:flex">
              <Link to="/#patients" className={topNavLinkClassName}>
                {footer.product.links.patients}
              </Link>
              <Link to="/#caregivers" className={topNavLinkClassName}>
                {footer.product.links.support}
              </Link>
              <Link to="/features" className={topNavLinkClassName}>
                {footer.product.links.features}
              </Link>
              <Link to="/pricing" className={topNavLinkClassName}>
                {footer.product.links.pricing}
              </Link>
            </nav>
            <div className="col-span-2 flex items-center justify-between gap-2 xl:col-span-1 xl:justify-end xl:gap-3">
              <div className="flex items-center gap-2">
                <ColorSchemeToggle />
                <LanguageSwitcher size="sm" />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  asChild
                  size="sm"
                  variant="ghost"
                  className="min-h-11 px-4"
                >
                  <Link to={href("/auth/sign-in")}>
                    {common.actions.signIn}
                  </Link>
                </Button>
                <div className="hidden sm:block">
                  <Button asChild size="sm" className="min-h-11 px-4">
                    <Link to={href("/auth/sign-up")}>
                      {common.actions.getStarted}
                    </Link>
                  </Button>
                </div>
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
                  <Link to="/#patients" className={footerLinkClassName}>
                    {footer.product.links.patients}
                  </Link>
                </li>
                <li>
                  <Link to="/#caregivers" className={footerLinkClassName}>
                    {footer.product.links.support}
                  </Link>
                </li>
                <li>
                  <Link to="/features" className={footerLinkClassName}>
                    {footer.product.links.features}
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className={footerLinkClassName}>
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
                  <Link to="/about" className={footerLinkClassName}>
                    {footer.company.links.about}
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className={footerLinkClassName}>
                    {footer.company.links.privacy}
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className={footerLinkClassName}>
                    {footer.company.links.terms}
                  </Link>
                </li>
                <li>
                  <Link to="/security" className={footerLinkClassName}>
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
                  <Link to="/help" className={footerLinkClassName}>
                    {footer.support.links.help}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className={footerLinkClassName}>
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
