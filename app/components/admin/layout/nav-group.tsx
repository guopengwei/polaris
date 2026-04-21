import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { Badge } from "~/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "~/components/ui/sidebar";
import type {
  NavItemCollapsible,
  NavItemLink,
  NavItemUnion,
} from "./navigation";

function isNavLink(item: NavItemUnion): item is NavItemLink {
  return !item.items;
}

function isActiveLink(currentPath: string, targetUrl?: string): boolean {
  if (!targetUrl) return false;

  const cleanCurrentPath = currentPath.split("?")[0] ?? "";
  const normalizedCurrentPath =
    cleanCurrentPath !== "/" && cleanCurrentPath.endsWith("/")
      ? cleanCurrentPath.slice(0, -1)
      : cleanCurrentPath;
  const normalizedTargetUrl =
    targetUrl !== "/" && targetUrl.endsWith("/")
      ? targetUrl.slice(0, -1)
      : targetUrl;

  // Full match.
  if (normalizedCurrentPath === normalizedTargetUrl) return true;

  // Parent path match: /admin/patients should match /admin/patients/:id.
  return normalizedCurrentPath.startsWith(`${normalizedTargetUrl}/`);
}

const NavBadge = ({ children }: { children: ReactNode }) => (
  <Badge className="rounded-full px-1.5 py-0 text-[10px]">{children}</Badge>
);

const SidebarMenuLink = ({
  item,
  href,
}: {
  item: NavItemLink;
  href: string;
}) => {
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActiveLink(href, item.url)}
        tooltip={item.title}
        className="gap-3"
      >
        <Link
          to={item.url}
          discover="none"
          prefetch="intent"
          onClick={() => setOpenMobile(false)}
          className="flex w-full items-center gap-3"
        >
          {item.icon && <item.icon />}
          <span className="truncate font-medium">{item.title}</span>
          {item.badge && <NavBadge>{item.badge}</NavBadge>}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

const SidebarMenuCollapsible = ({
  item,
  href,
}: {
  item: NavItemCollapsible;
  href: string;
}) => {
  const { setOpenMobile } = useSidebar();

  // Check if the current path is in this group or matches the group link
  const isGroupActive = Boolean(
    (item.url && isActiveLink(href, item.url)) ||
      item.items.some((subItem) => isActiveLink(href, subItem.url)),
  );

  return (
    <Collapsible
      asChild
      defaultOpen={isGroupActive}
      className="group/collapsible"
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.title} className="gap-3">
            {item.icon && <item.icon />}
            <span className="truncate font-medium">{item.title}</span>
            <span className="ml-auto flex items-center gap-1">
              {item.badge && <NavBadge>{item.badge}</NavBadge>}
              <ChevronRight className="transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
            </span>
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent className="CollapsibleContent">
          <SidebarMenuSub>
            {item.items.map((subItem) => (
              <SidebarMenuSubItem key={subItem.title}>
                <SidebarMenuSubButton
                  asChild
                  isActive={isActiveLink(href, subItem.url)}
                  className="h-10 gap-3 md:h-7"
                >
                  <Link
                    to={subItem.url}
                    discover="none"
                    prefetch="intent"
                    onClick={() => setOpenMobile(false)}
                    className="flex w-full items-center gap-3"
                  >
                    {subItem.icon && <subItem.icon />}
                    <span>{subItem.title}</span>
                    {subItem.badge && <NavBadge>{subItem.badge}</NavBadge>}
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
};

const SidebarMenuCollapsedDropdown = ({
  item,
  href,
}: {
  item: NavItemCollapsible;
  href: string;
}) => {
  // Check if the current path is in this group or matches the group link
  const isGroupActive = Boolean(
    (item.url && isActiveLink(href, item.url)) ||
      item.items.some((subItem) => isActiveLink(href, subItem.url)),
  );

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            tooltip={item.title}
            isActive={isGroupActive}
            className="gap-3"
          >
            {item.icon && <item.icon />}
            <span className="truncate font-medium">{item.title}</span>
            <span className="ml-auto flex items-center gap-1">
              {item.badge && <NavBadge>{item.badge}</NavBadge>}
              <ChevronRight className="transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
            </span>
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="right"
          align="start"
          sideOffset={6}
          className="min-w-56 rounded-xl"
        >
          <DropdownMenuLabel>
            {item.title} {item.badge ? `(${item.badge})` : ""}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {item.items.map((sub) => (
            <DropdownMenuItem key={`${sub.title}-${sub.url}`} asChild>
              <Link
                to={sub.url}
                discover="none"
                prefetch="intent"
                className={isActiveLink(href, sub.url) ? "bg-secondary" : ""}
              >
                {sub.icon && <sub.icon />}
                <span className="max-w-52 text-wrap">{sub.title}</span>
                {sub.badge && (
                  <span className="ml-auto text-xs">{sub.badge}</span>
                )}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  );
};

export function NavGroup({
  title,
  items,
}: {
  title?: string;
  items: NavItemUnion[];
}) {
  const { state } = useSidebar();
  const { pathname: href } = useLocation();

  return (
    <SidebarGroup>
      {title ? (
        <SidebarGroupLabel className="px-2.5 text-[10px] uppercase tracking-[0.12em]">
          {title}
        </SidebarGroupLabel>
      ) : null}
      <SidebarMenu>
        {items.map((item: NavItemUnion) => {
          const key = `${item.title}-${item.url ?? ""}`;

          if (isNavLink(item))
            return <SidebarMenuLink key={key} item={item} href={href} />;

          if (state === "collapsed")
            return (
              <SidebarMenuCollapsedDropdown key={key} item={item} href={href} />
            );

          return <SidebarMenuCollapsible key={key} item={item} href={href} />;
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
