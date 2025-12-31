/**
 * The users page is currently just a sample and will be improved in the future.
 */

import { data, href } from "react-router";
import { UsersTable } from "~/components/admin/users/users-table";
import { PageHeader } from "~/components/layout/page-header";
import { db } from "~/lib/database/db.server";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary } from "~/lib/i18n/meta";
import type { Route } from "./+types/index";

export const meta: Route.MetaFunction = ({ matches }) => {
  const t = getMetaDictionary(matches);
  return [{ title: t.admin.nav.users }];
};

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("admin.nav.users"),
    to: href("/admin/users"),
  }),
};

export async function loader(_: Route.LoaderArgs) {
  const users = await db.query.user.findMany();
  return data({
    users,
  });
}

export default function UsersPage({
  loaderData: { users },
}: Route.ComponentProps) {
  const t = useTranslations().admin;

  return (
    <>
      <PageHeader
        size="lg"
        title={
          <>
            {t.nav.users}
            <span className="ml-2 text-muted-foreground">({users.length})</span>
          </>
        }
      />
      <UsersTable data={users} />
    </>
  );
}
