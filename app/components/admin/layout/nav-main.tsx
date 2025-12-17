import { useTranslations } from "~/lib/i18n/context";
import { NavGroup } from "./nav-group";
import { buildNavigationGroups } from "./navigation";

export function NavMain() {
  const { admin } = useTranslations();
  const navigationGroups = buildNavigationGroups(admin.nav);

  return (
    <>
      {navigationGroups.map((props) => (
        <NavGroup key={props.id} {...props} />
      ))}
    </>
  );
}
