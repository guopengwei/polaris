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
import { isPatientRole } from "~/lib/constants/roles";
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
  const isPatient = isPatientRole(user.role);

  const items: MenuItem[] = [
    {
      title: t.account,
      url: href("/settings/account"),
      icon: UserIcon,
    },
    // Patient-specific credit management tab
    ...(isPatient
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
  return (
    <div className="-mx-4 sm:-mx-6 lg:-mx-8 sticky top-[var(--app-header-height)] z-app-header mb-8 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="relative flex gap-6 overflow-x-auto sm:gap-8">
          {menuItems.map((item) => (
            <NavLink
              key={item.title}
              to={item.url}
              className={({ isActive }) =>
                cn(
                  "relative flex items-center justify-start gap-1.5 py-4 text-muted-foreground",
                  {
                    "font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground after:content-['']":
                      isActive,
                  },
                )
              }
            >
              <item.icon className="size-4" />
              <span>{item.title}</span>
            </NavLink>
          ))}
          <div className="-z-10 absolute inset-x-0 bottom-0 h-0.5 bg-muted" />
        </div>
      </div>
    </div>
  );
}
