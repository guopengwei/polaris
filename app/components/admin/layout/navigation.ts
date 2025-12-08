import {
  GaugeIcon,
  SettingsIcon,
  ShieldIcon,
  StethoscopeIcon,
  UserCogIcon,
  UsersIcon,
} from "lucide-react";
import type { ComponentType } from "react";
import { href } from "react-router";

export type IconType = ComponentType<{
  className?: string;
  size?: number | string;
}>;

export interface BaseNavItem {
  title: string;
  icon?: IconType;
  badge?: string | number;
}

export interface NavItemLink extends BaseNavItem {
  url: string;
  items?: undefined; // Discriminator to differentiate from NavItemCollapsible
}

export interface NavItemCollapsible extends BaseNavItem {
  items: NavItemLink[]; // Sub-items are always links and cannot have further sub-items
  url?: string; // Optional, for cases where the collapsible item itself might have a base path
}

export type NavItemUnion = NavItemLink | NavItemCollapsible;

export interface NavGroupData {
  id: string;
  title?: string;
  items: NavItemUnion[];
}

export type AdminNavLabels = {
  dashboard: string;
  users: string;
  patients: string;
  systemSettings: string;
  roles: string;
  permissions: string;
  settings: string;
  cache: string;
};

export function buildNavigationGroups(labels: AdminNavLabels): NavGroupData[] {
  return [
    {
      id: "nav-a",
      items: [
        {
          icon: GaugeIcon,
          title: labels.dashboard,
          url: href("/admin"),
        },
        {
          icon: UsersIcon,
          title: labels.users,
          url: href("/admin/users"),
        },
        {
          icon: StethoscopeIcon,
          title: labels.patients,
          url: href("/admin/patients"),
        },
      ],
    },
    {
      id: "nav-b",
      title: labels.systemSettings,
      items: [
        {
          icon: UserCogIcon,
          title: labels.roles,
          url: "/admin/roles",
        },
        {
          icon: ShieldIcon,
          title: labels.permissions,
          url: "/admin/permissions",
        },
        {
          title: labels.settings,
          icon: SettingsIcon,
          items: [
            {
              title: labels.cache,
              url: "/admin/cache",
            },
          ],
        },
      ],
    },
  ];
}
