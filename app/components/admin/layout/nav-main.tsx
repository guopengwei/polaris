import { useTranslations } from "~/lib/i18n/context";
import { NavGroup } from "./nav-group";
import { buildNavigationGroups } from "./navigation";

export function NavMain() {
  const navLabels = useTranslations().admin?.nav ?? {
    dashboard: "Dashboard",
    users: "Users",
    patients: "Patients",
    systemSettings: "System Settings",
    roles: "Roles",
    permissions: "Permissions",
    settings: "Settings",
    cache: "Cache Management",
  };
  const navigationGroups = buildNavigationGroups(navLabels);

  return (
    <>
      {navigationGroups.map((props) => (
        <NavGroup key={props.id} {...props} />
      ))}
    </>
  );
}
