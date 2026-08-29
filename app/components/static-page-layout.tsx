import type * as React from "react";
import { PublicShell } from "~/components/public-shell";

interface StaticPageLayoutProps {
  children: React.ReactNode;
}

export function StaticPageLayout({ children }: StaticPageLayoutProps) {
  return <PublicShell>{children}</PublicShell>;
}
