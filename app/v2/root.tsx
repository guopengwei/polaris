import { useState } from "react";
import {
  isRouteErrorResponse,
  Links,
  type LoaderFunctionArgs,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
  useMatch,
  useRevalidator,
  useRouteError,
} from "react-router";
import { privateContext, viewContext } from "~/lib/v2/context.server";
import { useHydrated } from "../hooks/use-hydrated";
import { useNonce } from "../hooks/use-nonce";
import { KNOWN_LANGUAGES } from "../lib/i18n/config";
import { Language, locale, PrivateSite, useCopy } from "./language";
import { SessionView } from "./session-view";
import { UrgentHelp } from "./urgent-help";
import "../styles/care-space.css";

const brand = "Polaris";
export function loader({ request, context }: LoaderFunctionArgs) {
  return {
    lang: locale(request),
    live: context.get(privateContext),
    tag: context.get(viewContext),
    large:
      request.headers.get("Cookie")?.includes("polaris_v2_large=1") ?? false,
  };
}
export default function Root() {
  const { lang, large, tag, live } = useLoaderData<typeof loader>();
  return (
    <Language.Provider value={lang}>
      <PrivateSite.Provider value={live}>
        <Shell large={large} tag={tag} />
      </PrivateSite.Provider>
    </Language.Provider>
  );
}
function Shell({ large, tag }: { large: boolean; tag: string | null }) {
  const nonce = useNonce();
  const ready = useHydrated();
  const { lang, t, live } = useCopy();
  const guest = useMatch("/upload/:token");
  const { revalidate } = useRevalidator();
  const languageLabel = t("Language", "语言", "اللغة");
  return (
    <html
      className={large ? "large" : undefined}
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>
          {`${brand} · ${t("Care Space", "照护空间", "مساحة الرعاية")}`}
        </title>
        {tag && <meta name="care-view" content={tag} />}
        <Meta />
        <Links />
      </head>
      <body>
        <a className="skip" href="#app-main-content">
          {t("Skip to content", "跳到内容", "تخطي إلى المحتوى")}
        </a>
        <header>
          <div className="wrap bar">
            <a className="brand" href={live && tag ? "/inbox" : "/"}>
              {brand}
            </a>
            <span className="fixture">
              {live
                ? t("Private access", "仅限受邀用户", "وصول خاص")
                : t("Demo only", "仅供演示", "للتجربة فقط")}
            </span>
            <select
              aria-label={languageLabel}
              disabled={!ready}
              value={lang}
              onChange={(e) => {
                document.cookie =
                  "polaris_v2_lang=" +
                  e.target.value +
                  ";Path=/; SameSite=Strict";
                // A full reload would discard the guest's in-memory proof.
                if (guest) void revalidate();
                else location.reload();
              }}
            >
              {KNOWN_LANGUAGES.filter((l) =>
                ["en", "zh", "ar"].includes(l.code),
              ).map((l) => (
                <option value={l.code} key={l.code}>
                  {l.nativeName}
                </option>
              ))}
            </select>
          </div>
        </header>
        <main id="app-main-content" tabIndex={-1} className="wrap">
          <SessionView tag={tag}>
            <Outlet />
          </SessionView>
        </main>
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}
export function ErrorBoundary() {
  // A failed data request may discard both loaders and the provider. Read
  // only the existing page language, never a cached case or a draft.
  const [lang] = useState<ReturnType<typeof locale>>(() => {
    const value =
      typeof document === "undefined" ? "en" : document.documentElement.lang;
    return value === "ar" || value === "zh" ? value : "en";
  });
  return (
    <Language.Provider value={lang}>
      <Unavailable />
    </Language.Provider>
  );
}

function Unavailable() {
  const error = useRouteError();
  const { t, lang } = useCopy();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{brand}</title>
        <Links />
      </head>
      <body>
        <main id="app-main-content" tabIndex={-1} className="wrap">
          <h1>
            {isRouteErrorResponse(error) && error.status === 404
              ? t("Case unavailable", "无法访问此病例", "الحالة غير متاحة")
              : t(
                  "Could not load Care Space",
                  "无法加载照护空间",
                  "تعذّر تحميل مساحة الرعاية",
                )}
          </h1>
          <div role="alert">
            <UrgentHelp />
          </div>
          <a href="/">
            {t("Return to Polaris", "返回 Polaris", "العودة إلى Polaris")}
          </a>
        </main>
      </body>
    </html>
  );
}
