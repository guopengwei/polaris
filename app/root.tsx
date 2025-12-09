import { useEffect } from "react";
import {
  data,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from "react-router";
import { getToast } from "remix-toast";
import { toast as notify, Toaster } from "sonner";
import type { Route } from "./+types/root";
import { GeneralErrorBoundary } from "./components/error-boundary";
import { ProgressBar } from "./components/progress-bar";
import { useNonce } from "./hooks/use-nonce";
import {
  ColorSchemeScript,
  useColorScheme,
} from "./lib/color-scheme/components";
import { parseColorScheme } from "./lib/color-scheme/server";
import { getPublicEnv } from "./lib/env.server";
import { requestMiddleware } from "./lib/http.server";
import { DEFAULT_LANGUAGE, getLanguageMetadata } from "./lib/i18n/config";
import { I18nProvider } from "./lib/i18n/context";
import { resolveRequestLanguage } from "./lib/i18n/server";
import type { LanguageCode } from "./lib/i18n/types";
import stylesheet from "./styles/app.css?url";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Geist+Mono:wght@100..900&display=swap",
  },
];

export async function loader({ request }: Route.LoaderArgs) {
  await requestMiddleware(request);
  const colorScheme = await parseColorScheme(request);
  const { toast, headers } = await getToast(request);
  const { language, setCookie } = await resolveRequestLanguage(request);

  const responseHeaders = new Headers(headers);
  if (setCookie) {
    responseHeaders.append("Set-Cookie", setCookie);
  }

  return data(
    { ENV: getPublicEnv(), colorScheme, toast, language },
    { headers: responseHeaders },
  );
}

type LoaderData = Route.ComponentProps["loaderData"];

export function Layout({
  children,
  data,
}: {
  children: React.ReactNode;
  data: LoaderData;
}) {
  const nonce = useNonce();
  const colorScheme = useColorScheme();
  const language = data?.language ?? DEFAULT_LANGUAGE;
  const languageMetadata = getLanguageMetadata(language);

  return (
    <html
      lang={language}
      dir={languageMetadata.direction}
      className={`${colorScheme === "dark" ? "dark" : ""} touch-manipulation overflow-x-hidden`}
      suppressHydrationWarning
    >
      <head>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
        />
        <Meta />
        <Links />
        <ColorSchemeScript nonce={nonce} />
        <link rel="stylesheet" href={stylesheet} precedence="high" />
      </head>
      <body>
        <I18nProviderWithSync initialLanguage={language}>
          <ProgressBar />
          {children}
          <ScrollRestoration nonce={nonce} />
          <Scripts nonce={nonce} />
          <Toaster position="top-center" theme={colorScheme} />
        </I18nProviderWithSync>
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  const { ENV, toast } = loaderData;
  const nonce = useNonce();

  useEffect(() => {
    if (toast?.type === "error") {
      notify.error(toast.message);
    }
    if (toast?.type === "success") {
      notify.success(toast.message);
    }
  }, [toast]);

  return (
    <>
      <Outlet />
      <script
        nonce={nonce}
        // biome-ignore lint/security/noDangerouslySetInnerHtml: false positive
        dangerouslySetInnerHTML={{
          __html: `window.ENV = ${JSON.stringify(ENV)}`,
        }}
      />
    </>
  );
}

export function ErrorBoundary() {
  return <GeneralErrorBoundary />;
}

function I18nProviderWithSync({
  initialLanguage,
  children,
}: {
  initialLanguage?: LanguageCode;
  children: React.ReactNode;
}) {
  const rootData = useRouteLoaderData<typeof loader>("root");
  const language = rootData?.language ?? initialLanguage ?? DEFAULT_LANGUAGE;
  const languageMetadata = getLanguageMetadata(language);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = languageMetadata.direction;
  }, [language, languageMetadata.direction]);

  return <I18nProvider language={language}>{children}</I18nProvider>;
}
