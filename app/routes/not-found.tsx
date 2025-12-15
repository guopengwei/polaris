import { ErrorDisplay } from "~/components/error-boundary";
import { useTranslations } from "~/lib/i18n/context";
import type { Route } from "./+types/not-found";

export const meta: Route.MetaFunction = () => [{ title: "Not Found" }];

export async function loader() {
  throw new Response("Not found", { status: 404 });
}

export async function action() {
  throw new Response("Not found", { status: 404 });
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
