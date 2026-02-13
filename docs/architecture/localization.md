# Localization (i18n)

Polaris supports multiple UI languages via a dictionary-based i18n system. The request
language is resolved on the server, a merged translation dictionary is attached to the
root loader data, and the UI reads translations through a provider-backed context.

## Request language resolution

Server-side language selection is handled by `resolveRequestLanguage(request)`:

1. URL override: `?lang=<supported>`
2. Cookie: `__polaris_lang`
3. Header: `Accept-Language` (supported values only)
4. Default: `en`

Source: `app/lib/i18n/server.ts`

## Dictionaries

- Base (fallback) dictionary: English (`app/lib/i18n/locales/en.ts`)
- Other locales provide overrides (`app/lib/i18n/locales/*.ts`)
- **Code Splitting**: Locales are loaded on-demand using dynamic imports in `app/lib/i18n/dictionaries.ts`. Each non-English locale is bundled into its own chunk.
- **Synchronous Access**: For tests and audit scripts, `app/lib/i18n/dictionaries.sync.ts` provides static imports of all locales.
- A merged dictionary is produced by overlaying overrides on top of the fallback so
  missing keys fall back to English.

Source: `app/lib/i18n/dictionaries.ts`

## Root loader + runtime state

The root loader resolves the request language and attaches `{ language, dictionary }`
to loader data. Dictionary loading is done via a lazy import and falls back to the
English dictionary if the import fails.

Source: `app/root.tsx`

On the client, the root layout sets `window.__POLARIS_I18N__` so non-React callers can
read the current language/direction/dictionary.

Source: `app/lib/i18n/runtime.client.ts`

## Using translations in UI

- Use `useTranslations()` to read translation groups.
- Use `useI18n()` when you need the active `language` or `direction`.
- **Pluralization**: Support for pluralization is provided via `formatPluralTranslation` using `Intl.PluralRules`. Translation keys should follow the `PluralTranslation` type (one, other, few, many, etc.).

Source: `app/lib/i18n/context.tsx`, `app/lib/i18n/format.ts`

## Date formatting

For user-facing dates, prefer `formatDate(value, format, language)` and pass the
current UI language from `useI18n().language`.

- Uses `Intl.DateTimeFormat` under the hood (locale-aware month/day names).
- If `value` is a timestamp string with an explicit offset (e.g. `2025-01-01T00:00:00-08:00`)
  and `format` is `yyyy-MM-dd`, the date portion is preserved relative to the provided
  offset to avoid boundary/DST surprises.
- Invalid inputs fall back to the original string (or `String(date)` for `Date` inputs).

Source: `app/lib/utils.ts`

## Adding a new language

1. Add the language to `SUPPORTED_LANGUAGES` in `app/lib/i18n/config.ts`.
2. Add an entry to `INTL_LOCALE_TAG_MAP` in `app/lib/i18n/intl.ts`.
3. Create a locale override in `app/lib/i18n/locales/<code>.ts`.
4. Register it in `app/lib/i18n/dictionaries.ts`.
