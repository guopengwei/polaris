import { useRouteLoaderData } from "react-router";
import type { loader as authAdminLayoutLoader } from "~/routes/admin/layout";
import type { loader as authLayoutLoader } from "~/routes/layout";

export function useAuthUser() {
  const authenticatedData =
    useRouteLoaderData<typeof authLayoutLoader>("routes/layout");
  const adminData = useRouteLoaderData<typeof authAdminLayoutLoader>(
    "routes/admin/layout",
  );
  const data = resolveAuthUserData(authenticatedData, adminData);
  return { ...data };
}

export function resolveAuthUserData<TDashboard, TAdmin>(
  dashboardData: TDashboard | undefined,
  adminData: TAdmin | undefined,
): TDashboard | TAdmin {
  const data = dashboardData ?? adminData;
  if (!data) throw new Error("No user data found.");
  return data;
}

export function useAuthAdmin() {
  const data = useRouteLoaderData<typeof authAdminLayoutLoader>(
    "routes/admin/layout",
  );
  if (!data) throw new Error("No admin user data found.");
  return { ...data };
}
