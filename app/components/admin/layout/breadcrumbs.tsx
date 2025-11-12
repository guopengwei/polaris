import React, { useMemo } from "react";
import { Link, type UIMatch, useMatches } from "react-router";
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

export const Breadcrumbs: React.FC = () => {
  const matches = useMatches();
  const translations = useTranslations();

  const items = useMemo(() => {
    // Create a translation function that mimics the expected interface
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

    // Flatten all breadcrumb items
    const allItems: ProcessedBreadcrumbItem[] = [];

    for (const match of relevantMatches) {
      const itemInfo = match.handle.breadcrumb(t, match.data);
      const itemsArray = Array.isArray(itemInfo) ? itemInfo : [itemInfo];

      for (const item of itemsArray) {
        allItems.push({
          ...item,
          isCurrentPage: false, // Will be set later
        });
      }
    }

    // Mark the last item as current page
    const lastItem = allItems[allItems.length - 1];
    if (lastItem) {
      lastItem.isCurrentPage = true;
    }

    return allItems;
  }, [matches, translations]);

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((item, idx) => (
          <React.Fragment key={`${item.label}-${idx}`}>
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
