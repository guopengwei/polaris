import { Form, href, Link, useNavigation } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { useTranslations } from "~/lib/i18n/context";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { searchAdminDirectory } from "~/lib/services/admin-cross-search.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/search";

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.common?.actions?.search);

export const handle = {
  breadcrumb: (t: (key: string) => string) => ({
    label: t("common.actions.search"),
    to: href("/admin/search"),
  }),
};

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") throw new Response(null, { status: 403 });
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  try {
    return { query, results: await searchAdminDirectory(query), failed: false };
  } catch {
    return { query, results: [], failed: true };
  }
}

export default function AdminSearchRoute({
  loaderData: { query, results, failed },
}: Route.ComponentProps) {
  const { admin, common } = useTranslations();
  const navigation = useNavigation();
  const isLoading = navigation.state === "loading";
  return (
    <div className="space-y-6">
      <PageHeader title={common.actions.search} />
      <Form method="get" className="flex items-end gap-2">
        <div className="flex-1 space-y-2">
          <Label htmlFor="admin-search">{common.actions.search}</Label>
          <Input
            id="admin-search"
            name="q"
            defaultValue={query}
            maxLength={80}
            autoComplete="off"
          />
        </div>
        <Button type="submit" className="min-h-11">
          {common.actions.search}
        </Button>
      </Form>
      <div className="grid gap-3" aria-live="polite" aria-busy={isLoading}>
        {isLoading ? (
          <p className="text-muted-foreground">{common.status.loading}</p>
        ) : failed ? (
          <p className="text-destructive" role="alert">
            {common.messages.pleaseTryAgain}
          </p>
        ) : query.length < 2 ? (
          <p className="text-muted-foreground">
            {admin.users.table.search.placeholder}
          </p>
        ) : results.length === 0 ? (
          <p className="text-muted-foreground">
            {common.messages.noResultsFound}
          </p>
        ) : null}
        {results.length === 20 ? (
          <p className="text-muted-foreground text-sm" role="status">
            {common.status.info}: {results.length}
          </p>
        ) : null}
        {results.map((result) => (
          <Card key={result.id}>
            <CardContent className="p-0">
              <Link
                to={result.href}
                className="flex min-h-11 items-center justify-between gap-4 p-4 hover:bg-muted/50"
              >
                <span>
                  <span className="block font-medium">{result.name}</span>
                  <span className="block text-muted-foreground text-sm">
                    {result.email}
                  </span>
                </span>
                <span className="text-muted-foreground text-sm">
                  {result.kind === "patient"
                    ? admin.nav.patients
                    : result.kind === "caregiver"
                      ? admin.nav.caregivers
                      : admin.nav.users}
                </span>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
