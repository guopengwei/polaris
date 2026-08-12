import {
  BellIcon,
  CoinsIcon,
  GlobeIcon,
  HardDriveIcon,
  KeyIcon,
  Link2Icon,
  type LucideIcon,
  SunMoonIcon,
  UserIcon,
} from "lucide-react";
import { href, NavLink } from "react-router";
import { useAuthUser } from "~/hooks/use-auth-user";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { useTranslations } from "~/lib/i18n/context";

import { cn } from "~/lib/utils";

interface MenuItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

function useMenuItems(): MenuItem[] {
  const t = useTranslations().dashboard.settings.menu;
  const { user } = useAuthUser();
  const showCredits = isPatientRole(user.role) || isCaregiverRole(user.role);

  const items: MenuItem[] = [
    {
      title: t.account,
      url: href("/settings/account"),
      icon: UserIcon,
    },
    ...(showCredits
      ? ([
          {
            title: t.credits,
            url: href("/settings/credits"),
            icon: CoinsIcon,
          },
        ] as MenuItem[])
      : []),
    {
      title: t.appearance,
      url: href("/settings/appearance"),
      icon: SunMoonIcon,
    },
    {
      title: t.language,
      url: href("/settings/language"),
      icon: GlobeIcon,
    },
    {
      title: t.connections,
      url: href("/settings/connections"),
      icon: Link2Icon,
    },
    {
      title: t.notifications,
      url: href("/settings/notifications"),
      icon: BellIcon,
    },
    {
      title: t.sessions,
      url: href("/settings/sessions"),
      icon: HardDriveIcon,
    },
    {
      title: t.password,
      url: href("/settings/password"),
      icon: KeyIcon,
    },
  ];

  return items;
}

export function Menu() {
  const menuItems = useMenuItems();
  const settingsT = useTranslations().dashboard.settings.menu;
  return (
    <div className="sticky top-[var(--app-header-height)] z-app-header -mx-4 mb-8 px-4 pt-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="rounded-2xl border border-border/60 bg-background px-2 py-2 shadow-sm">
        <nav
          className="flex gap-2 overflow-x-auto"
          aria-label={settingsT.title}
        >
          {menuItems.map((item) => (
            <NavLink
              key={item.title}
              to={item.url}
              discover="none"
              prefetch="intent"
              className={({ isActive }) =>
                cn(
                  "inline-flex min-h-11 items-center justify-start gap-2 rounded-full border border-transparent px-3 py-2 text-muted-foreground text-sm transition-colors duration-200",
                  {
                    "border-border/70 bg-background font-medium text-foreground shadow-sm":
                      isActive,
                    "hover:border-border/60 hover:bg-background hover:text-foreground":
                      !isActive,
                  },
                )
              }
            >
              <item.icon className="size-4" />
              <span>{item.title}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
