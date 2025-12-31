import { ArrowLeftIcon, ShieldAlert } from "lucide-react";
import {
  Link,
  type LoaderFunctionArgs,
  type MetaFunction,
  useSearchParams,
} from "react-router";

import { Container } from "~/components/layout/container";
import { Button } from "~/components/ui/button";
import { serverAuth } from "~/lib/auth/auth.server";
import { useTranslations } from "~/lib/i18n/context";
import { formatTranslation } from "~/lib/i18n/format";
import { getMetaDictionary } from "~/lib/i18n/meta";

export const meta: MetaFunction = ({ matches }) => {
  const t = getMetaDictionary(matches).auth.betterError;
  return [{ title: t.metaTitle }];
};

export async function loader({ request }: LoaderFunctionArgs) {
  return serverAuth.handler(request);
}

export default function BetterError() {
  const t = useTranslations().auth.betterError;
  const [searchParams] = useSearchParams();
  const error = searchParams.get("error");
  const error_description = searchParams.get("error_description");

  return (
    <Container className="flex min-h-svh items-center py-12">
      <div className="mx-auto flex max-w-sm flex-col items-center text-center">
        <p className="rounded-full bg-muted p-3 font-medium">
          <ShieldAlert className="h-6 w-6" />
        </p>

        <h1 className="mt-2 font-semibold text-xl md:text-2xl">{t.title}</h1>

        <p className="mt-2 text-muted-foreground">
          {error_description ? error_description : t.descriptionFallback}
        </p>

        <div className="mt-6 flex w-full shrink-0 items-center justify-center space-x-3">
          <Button variant="outline" asChild>
            <Link to="/auth/sign-in">
              <ArrowLeftIcon className="size-4" />
              {t.actions.signIn}
            </Link>
          </Button>

          <Button asChild>
            <Link to="/">{t.actions.goHome}</Link>
          </Button>
        </div>

        <p className="mt-6 text-muted-foreground text-xs underline decoration-1 decoration-muted-foreground/30 decoration-wavy underline-offset-2">
          {formatTranslation(t.errorCodeTemplate, { code: error ?? "" })}
        </p>
      </div>
    </Container>
  );
}
