import { ErrorDisplay } from "~/components/error-boundary";
import { useTranslations } from "~/lib/i18n/context";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { getMetaDictionary, pageTitle } from "~/lib/i18n/meta";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import type { Route } from "./+types/not-found";

export const meta: Route.MetaFunction = ({ matches }) =>
  pageTitle(getMetaDictionary(matches)?.notFound?.title);

export async function loader({ request }: Route.LoaderArgs) {
  const { language } = await resolveRequestLanguage(request);
  throw new Response(getMergedDictionary(language).notFound.content, {
    status: 404,
  });
}

export async function action({ request }: Route.ActionArgs) {
  const { language } = await resolveRequestLanguage(request);
  throw new Response(getMergedDictionary(language).notFound.content, {
    status: 404,
  });
}

export default function NotFound() {
  return <ErrorBoundary />;
}

export function ErrorBoundary() {
  const { notFound } = useTranslations();
  return (
    <ErrorDisplay
      message={notFound.message}
      detail={notFound.detail}
      title={notFound.title}
    />
  );
}
