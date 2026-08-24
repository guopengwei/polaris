import React, { useMemo } from "react";
import { Link, type UIMatch, useLocation, useMatches } from "react-router";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb";
import { useTranslations } from "~/lib/i18n/context";

export interface BreadcrumbItemInfo {
  label: string;
  to?: string;
}

export interface ProcessedBreadcrumbItem extends BreadcrumbItemInfo {
  isCurrentPage: boolean;
}

type RouteHandleWithBreadcrumb<LoaderData = unknown> = {
  breadcrumb: (
    t: (key: string) => string,
    loaderData?: LoaderData,
  ) => BreadcrumbItemInfo | BreadcrumbItemInfo[];
};

function routeHasBreadcrumb(
  match: UIMatch<unknown, unknown>,
): match is UIMatch<unknown, RouteHandleWithBreadcrumb> {
  const handle = match.handle as Partial<RouteHandleWithBreadcrumb> | undefined;
  return (
    typeof handle === "object" &&
    handle !== null &&
    typeof handle.breadcrumb === "function"
  );
}

export const Breadcrumbs: React.FC<{ mobileOnly?: boolean }> = ({
  mobileOnly,
}) => {
  const matches = useMatches();
  const { pathname } = useLocation();
  const translations = useTranslations();

  const items = useMemo(() => {
    // ... (rest of useMemo logic)
    const t = (key: string) => {
      const keys = key.split(".");
      let result: unknown = translations;
      for (const k of keys) {
        if (result && typeof result === "object" && k in result) {
          result = (result as Record<string, unknown>)[k];
        } else {
          return key;
        }
      }
      return typeof result === "string" ? result : key;
    };

    const relevantMatches = matches.filter(routeHasBreadcrumb);

    const allItems: ProcessedBreadcrumbItem[] = [];

    for (const match of relevantMatches) {
      const itemInfo = match.handle.breadcrumb(t, match.data);
      const itemsArray = Array.isArray(itemInfo) ? itemInfo : [itemInfo];

      for (const item of itemsArray) {
        allItems.push({
          ...item,
          isCurrentPage: false,
        });
      }
    }

    const supportPatientMatch = pathname.match(
      /^\/dashboard\/support\/patients\/[^/]+(?:\/([^/]+))?/,
    );
    if (supportPatientMatch) {
      const supportTab = supportPatientMatch[1] ?? "summary";
      const supportTabs = translations.supportWorkspace.layout.tabs;
      const supportTabTitle =
        supportTab in supportTabs
          ? supportTabs[supportTab as keyof typeof supportTabs]
          : null;
      if (supportTabTitle) {
        allItems.push({ label: supportTabTitle, isCurrentPage: false });
      }
    }

    const lastItem = allItems[allItems.length - 1];
    if (lastItem) {
      lastItem.isCurrentPage = true;
    }

    return allItems;
  }, [matches, pathname, translations]);

  if (mobileOnly) {
    const supportPatientMatch = pathname.match(
      /^\/dashboard\/support\/patients\/[^/]+(?:\/([^/]+))?/,
    );
    const supportTab = supportPatientMatch?.[1] ?? "summary";
    const supportTabs = translations.supportWorkspace.layout.tabs;
    const supportTabTitle =
      supportPatientMatch && supportTab in supportTabs
        ? supportTabs[supportTab as keyof typeof supportTabs]
        : null;
    const lastItem = items[items.length - 1];
    const label = supportTabTitle ?? lastItem?.label;
    return label ? <span className="truncate">{label}</span> : null;
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((item, idx) => (
          <React.Fragment key={item.to || `${item.label}-${idx}`}>
            {idx > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {item.to && !item.isCurrentPage ? (
                <BreadcrumbLink asChild>
                  <Link to={item.to}>{item.label}</Link>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{item.label}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </React.Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
};
