import { ColorSchemeToggle } from "~/components/color-scheme-toggle";
import { AuthenticatedAppBar } from "~/components/layout/authenticated-app-bar";
import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { UserNav } from "~/components/user-nav";
import { Breadcrumbs } from "./breadcrumbs";

export function AppHeader() {
  return (
    <AuthenticatedAppBar
      leading={
        <>
          <SidebarTrigger className="size-11 md:size-9" />
          <Separator
            orientation="vertical"
            className="ms-2 hidden h-5 md:block"
          />
        </>
      }
      title={
        <>
          <span className="md:hidden">
            <Breadcrumbs mobileOnly />
          </span>
          <span className="hidden min-w-0 text-sm md:block">
            <Breadcrumbs />
          </span>
        </>
      }
      actions={
        <ColorSchemeToggle className="hidden size-10 sm:inline-flex md:size-9" />
      }
      accountAction={<UserNav />}
    />
  );
}
