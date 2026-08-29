import { lazy, Suspense, useEffect } from "react";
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
import { showToast } from "~/lib/toast.client";
import type { Route } from "./+types/root";
import { GeneralErrorBoundary } from "./components/error-boundary";
import { ProgressBar } from "./components/progress-bar";
import { TooltipProvider } from "./components/ui/tooltip";
import { useNonce } from "./hooks/use-nonce";
import { serverAuth } from "./lib/auth/auth.server";
import {
  ColorSchemeScript,
  useColorScheme,
} from "./lib/color-scheme/components";
import { parseColorScheme } from "./lib/color-scheme/server";
import { getPublicEnv } from "./lib/env.server";
import { requestMiddleware } from "./lib/http.server";
import {
  DEFAULT_LANGUAGE,
  getLanguageMetadata,
  isLanguageCode,
  resolveKnownLanguageCode,
} from "./lib/i18n/config";
import { I18nProvider } from "./lib/i18n/context";
import { getMergedDictionary } from "./lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "./lib/i18n/format";
import { recordLanguageResolution } from "./lib/i18n/language-observability.server";
import {
  resolveLanguagePreference,
  resolveRequestLanguage,
  serializeLanguage,
} from "./lib/i18n/server";
import type { LanguageCode, LanguageFallbackReason } from "./lib/i18n/types";
import { serializeJsonForScript } from "./lib/security/script";
import { setUserLanguage } from "./lib/services/user-language.server";
import { useTextSize } from "./lib/text-size/components";
import { parseTextSize } from "./lib/text-size/server";
import { reportError } from "./lib/utils/error-reporting.server";
import stylesheet from "./styles/app.css?url";

const FALLBACK_SKIP_TO_MAIN_CONTENT = "Skip to main content";
const LazyToaster = lazy(() =>
  import("~/components/sonner.client").then((module) => ({
    default: module.Toaster,
  })),
);

export const links: Route.LinksFunction = () => [
  {
    rel: "preload",
    as: "font",
    href: "/fonts/Geist/Geist-VariableFont_wght.woff2",
    type: "font/woff2",
    crossOrigin: "anonymous",
  },
  {
    rel: "preload",
    as: "font",
    href: "/fonts/Geist_Mono/GeistMono-VariableFont_wght.woff2",
    type: "font/woff2",
    crossOrigin: "anonymous",
  },
];

export async function loader({ request, context }: Route.LoaderArgs) {
  const [, colorScheme, textSize, { toast, headers }] = await Promise.all([
    requestMiddleware(request),
    parseColorScheme(request),
    parseTextSize(request),
    getToast(request),
  ]);
  const requestResolution = await resolveRequestLanguage(request);
  const { setCookie, source: requestLanguageSource } = requestResolution;

  let languageResolution = requestResolution;
  let language = requestResolution.effectiveLanguage;
  let dictionary = getMergedDictionary(DEFAULT_LANGUAGE);
  let sessionLanguageCookie: string | null = null;

  // When authenticated, the account-level preference is the source of truth for
  // UI language (and should not be overridden via URL/cookie toggles).
  try {
    const session = await serverAuth.api.getSession({
      headers: request.headers,
    });

    const preferredLanguage = session?.user?.preferredLanguage;
    if (preferredLanguage && isLanguageCode(preferredLanguage)) {
      languageResolution = resolveLanguagePreference(
        preferredLanguage,
        "stored",
      );
      language = languageResolution.effectiveLanguage;
      sessionLanguageCookie = await serializeLanguage(preferredLanguage);
    } else if (session?.user?.id) {
      // Initialize language once for legacy accounts that pre-date
      // preferredLanguage (new sign-ups set it explicitly). URL/cookie
      // overrides are intentionally ignored for this bootstrap value.
      let bootstrapResolution = requestResolution;
      if (requestLanguageSource === "url") {
        const sanitizedUrl = new URL(request.url);
        sanitizedUrl.searchParams.delete("lang");
        const headers = new Headers(request.headers);
        const fallbackResolution = await resolveRequestLanguage(
          new Request(sanitizedUrl.toString(), { headers }),
        );
        bootstrapResolution = fallbackResolution;
      }

      const bootstrapPreference =
        resolveKnownLanguageCode(bootstrapResolution.requestedLanguage) ??
        bootstrapResolution.effectiveLanguage;
      await setUserLanguage(session.user.id, bootstrapPreference);
      languageResolution = resolveLanguagePreference(
        bootstrapPreference,
        "stored",
      );
      language = languageResolution.effectiveLanguage;
      sessionLanguageCookie = await serializeLanguage(bootstrapPreference);
    }
  } catch {
    // If auth lookup fails, fall back to request-derived language.
  }

  try {
    dictionary = getMergedDictionary(language);
  } catch (error) {
    language = DEFAULT_LANGUAGE;
    languageResolution = {
      ...languageResolution,
      effectiveLanguage: DEFAULT_LANGUAGE,
      language: DEFAULT_LANGUAGE,
      fallbackReason: "dictionary_load_failed",
    };
    reportError("Failed to load i18n dictionary", error, {
      operation: "loadI18nDictionary",
      language: languageResolution.requestedLanguage,
    });
  }

  if (languageResolution.fallbackReason) {
    recordLanguageResolution({
      env: context.cloudflare.env,
      feature: "root-render",
      resolution: languageResolution,
      requestId: request.headers.get("cf-ray"),
    });
  }

  const responseHeaders = new Headers(headers);
  if (sessionLanguageCookie) {
    responseHeaders.append("Set-Cookie", sessionLanguageCookie);
  } else if (setCookie) {
    responseHeaders.append("Set-Cookie", setCookie);
  }

  return data(
    {
      ENV: getPublicEnv(),
      colorScheme,
      textSize,
      toast,
      language,
      dictionary,
      languageResolution,
    },
    { headers: responseHeaders },
  );
}

type LoaderData = Route.ComponentProps["loaderData"];
const EMPTY_DICTIONARY = {} as NonNullable<LoaderData["dictionary"]>;

export function Layout({
  children,
  data,
}: {
  children: React.ReactNode;
  data: LoaderData;
}) {
  const nonce = useNonce();
  const colorScheme = useColorScheme();
  const textSize = useTextSize();
  const language = data?.language ?? DEFAULT_LANGUAGE;
  const languageMetadata = getLanguageMetadata(language);
  const dictionary = data?.dictionary;

  return (
    <html
      lang={language}
      dir={languageMetadata.direction}
      className={`${colorScheme === "dark" ? "dark" : ""} ${textSize === "large" ? "text-size-large" : ""} touch-manipulation overflow-x-hidden`}
      suppressHydrationWarning
    >
      <head>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0891b2" />
        <Meta />
        <Links />
        <ColorSchemeScript nonce={nonce} />
        <link rel="stylesheet" href={stylesheet} />
      </head>
      <body>
        <a
          href="#app-main-content"
          className="sr-only fixed top-2 left-2 z-[100] rounded-md bg-background px-4 py-2 text-foreground shadow focus:not-sr-only"
        >
          {dictionary?.common.accessibility.skipToMainContent ??
            FALLBACK_SKIP_TO_MAIN_CONTENT}
        </a>
        <I18nProviderWithSync
          initialLanguage={language}
          initialDictionary={dictionary}
        >
          <TooltipProvider delayDuration={0}>
            <ProgressBar />
            <LocaleAvailabilityNotice
              dictionary={dictionary}
              requestedLanguage={
                data?.languageResolution?.requestedLanguage ?? language
              }
              fallbackReason={data?.languageResolution?.fallbackReason ?? null}
            />
            <div>{children}</div>
            <ScrollRestoration nonce={nonce} />
            <Scripts nonce={nonce} />
            <Suspense fallback={null}>
              <LazyToaster position="top-center" theme={colorScheme} />
            </Suspense>
          </TooltipProvider>
        </I18nProviderWithSync>
      </body>
    </html>
  );
}

function LocaleAvailabilityNotice({
  dictionary,
  requestedLanguage,
  fallbackReason,
}: {
  dictionary: LoaderData["dictionary"];
  requestedLanguage: string;
  fallbackReason: LanguageFallbackReason;
}) {
  if (!dictionary || !fallbackReason) {
    return null;
  }

  const copy = dictionary.common.localeAvailability;
  const knownLanguage = resolveKnownLanguageCode(requestedLanguage);
  const languageLabel = knownLanguage
    ? getLanguageMetadata(knownLanguage).nativeName
    : requestedLanguage;
  const message =
    fallbackReason === "dictionary_load_failed"
      ? copy.dictionaryLoadFailed
      : formatTranslation(
          fallbackReason === "locale_not_released"
            ? copy.unavailableTemplate
            : copy.unsupportedTemplate,
          { language: languageLabel },
        );

  return (
    <div
      role="status"
      className="border-border border-b bg-muted/70 px-4 py-2 text-foreground text-sm"
    >
      <p className="mx-auto max-w-7xl">
        <span className="font-medium">{copy.title}:</span> {message}
      </p>
    </div>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  const { ENV, toast } = loaderData;
  const nonce = useNonce();
  const envScript = `window.ENV = ${serializeJsonForScript(ENV)};`;

  useEffect(() => {
    if (toast?.type === "error") {
      void showToast("error", toast.message);
    }
    if (toast?.type === "success") {
      void showToast("success", toast.message);
    }
  }, [toast]);

  return (
    <>
      <Outlet />
      <script nonce={nonce}>{envScript}</script>
    </>
  );
}

export function ErrorBoundary() {
  return <GeneralErrorBoundary />;
}

function I18nProviderWithSync({
  initialLanguage,
  initialDictionary,
  children,
}: {
  initialLanguage?: LanguageCode;
  initialDictionary?: LoaderData["dictionary"];
  children: React.ReactNode;
}) {
  const rootData = useRouteLoaderData<typeof loader>("root");
  let language = rootData?.language ?? initialLanguage ?? DEFAULT_LANGUAGE;
  let dictionary = rootData?.dictionary ?? initialDictionary;

  if (!dictionary) {
    language = DEFAULT_LANGUAGE;
    dictionary = EMPTY_DICTIONARY;
  }

  const languageMetadata = getLanguageMetadata(language);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = languageMetadata.direction;
  }, [language, languageMetadata.direction]);

  if (typeof window !== "undefined") {
    (window as unknown as { __POLARIS_I18N__?: unknown }).__POLARIS_I18N__ = {
      language,
      direction: languageMetadata.direction,
      dictionary,
    };
  }

  return (
    <I18nProvider language={language} dictionary={dictionary}>
      {children}
    </I18nProvider>
  );
}
