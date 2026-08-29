import { useTranslations } from "~/lib/i18n/context";
import { NavGroup } from "./nav-group";
import { buildNavigationGroups } from "./navigation";

export function NavMain() {
  const { admin, common } = useTranslations();
  const navigationGroups = buildNavigationGroups({
    ...admin.nav,
    research: admin.dashboard.researchOperations.title,
    operations: admin.nav.systemSettings,
    search: common.actions.search,
  });

  return (
    <>
      {navigationGroups.map((props) => (
        <NavGroup key={props.id} {...props} />
      ))}
    </>
  );
}
