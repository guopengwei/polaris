import { Form, Link } from "react-router";
import { PageHeader } from "~/components/layout/page-header";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { useTranslations } from "~/lib/i18n/context";
import { searchAdminDirectory } from "~/lib/services/admin-cross-search.server";
import { requireUser } from "~/middlewares/auth-guard";
import type { Route } from "./+types/search";

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request);
  if (user.role !== "admin") throw new Response(null, { status: 403 });
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  return { query, results: await searchAdminDirectory(query) };
}

export default function AdminSearchRoute({
  loaderData: { query, results },
}: Route.ComponentProps) {
  const { admin, common } = useTranslations();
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
      <div className="grid gap-3">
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
