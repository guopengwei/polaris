# Localization (i18n)

Polaris supports multiple UI languages via a dictionary-based i18n system. The request
language is resolved on the server, a merged translation dictionary is attached to the
root loader data, and the UI reads translations through a provider-backed context.

## Request language resolution

The system uses a tiered approach to resolve the UI and AI output language:

1. **Account Preference**: The `user.preferredLanguage` field in the database (source of truth for authenticated users).
2. **URL Override**: `?lang=<supported>` (overrides everything for the current request).
3. **Cookie**: `__polaris_lang` (used for anonymous users or when bootstrapping).
4. **Header**: `Accept-Language` (browser preference fallback).
5. **Default**: `en`

The `root.tsx` loader ensures the session's `preferredLanguage` is synchronized to the `__polaris_lang` cookie for consistent behavior across all services.

Source: `app/lib/i18n/server.ts`, `app/root.tsx`

## Dictionaries

- Base (fallback) dictionary: English (`app/lib/i18n/locales/en.ts`)
- Other locales provide overrides (`app/lib/i18n/locales/*.ts`)
- **Code Splitting**: Locales are loaded on-demand using dynamic imports in `app/lib/i18n/dictionaries.ts`. Each non-English locale is bundled into its own chunk.
- **Synchronous Access**: For server-side tests and loaders, `app/lib/i18n/dictionaries.sync.server.ts` provides static imports of all locales.
- **Pricing Overrides**: Feature-specific pricing translations (e.g., currency symbols, local price points) are managed in `app/lib/i18n/pricing-locales.ts` and merged after the main locale dictionary is loaded.
- A merged dictionary is produced by overlaying overrides on top of the fallback so missing keys fall back to English.
- **Structural Consistency**: All locale files should follow the same internal key order as the English base dictionary to ensure maintainability and predictable code-splitting boundaries.

Source: `app/lib/i18n/dictionaries.ts`, `app/lib/i18n/dictionaries.sync.server.ts`

## Language Management

- **Sign-up / Onboarding**: Users select their preferred language during registration.
- **Settings**: Users can update their language preference in the Account Settings page.
- **Auto-Bootstrap**: For legacy accounts missing a preference, the root loader automatically initializes the field based on the request language.
- **Language Mismatch Protection**: Polaris prevents "language drift" by hiding AI reports (Guidelines, Second Opinion) generated in a language different from the current account preference. A prominent alert informs the user and provides a CTA to regenerate the report in their current language.
- **Support Workspace Translation**: Caregivers can translate AI reports on-the-fly to their own preferred language. These translations are cached in KV with a permanent TTL (null) to avoid redundant AI calls, while the original report remains in the patient's preferred language.
- **Service Layer**: The `getUserLanguagePreference` and `resolveEffectiveAiLanguage` helpers in `app/lib/services/user-language.server.ts` handle resolution and preference management across the application.
- **Resolution Path**: `EffectiveAiLanguageResolution` prioritized stored `user.preferredLanguage` before falling back to request-derived language (URL > Cookie > Header > Default).

## Legal Compliance

Polaris includes jurisdiction-specific legal compliance for all 14 supported locales.
- **Consolidation**: Legal documents (Terms of Service, Privacy Policy) are consolidated in `app/lib/i18n/legal-documents.ts` to reduce duplication.
- **Loading**: Documents are loaded asynchronously via `app/lib/i18n/legal-documents-loader.ts` to ensure clean localization handling in static pages.
- **Jurisdiction-Specifics**: Includes specific references to local laws (e.g., PDPA 2012 for Singapore, GDPR for Europe, PIPL for China) and local governing law clauses.
- **Privacy Age Thresholds**: Privacy logic respects locale-specific age thresholds for children (e.g., 16 for FR/DE/ES, 14 for ZH/KO).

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
- **Local Date Preservation**: For date-only values like self-reports, biomarker readings, and report dates, Polaris parses the YYYY-MM-DD prefix as a local date (ignoring UTC suffixes) to ensure the recorded date remains consistent across different timezones, preventing shifts due to offset calculation. Document dates automatically cascade to associated findings when updated.
- Invalid inputs fall back to the original string (or `String(date)` for `Date` inputs).

Source: `app/lib/utils.ts`, `app/lib/patient-insights/summaries.ts`

## Adding a new language

1. Add the language to `SUPPORTED_LANGUAGES` in `app/lib/i18n/config.ts`.
2. Add an entry to `INTL_LOCALE_TAG_MAP` in `app/lib/i18n/intl.ts`.
3. Create a locale override in `app/lib/i18n/locales/<code>.ts`.
4. Register it in `app/lib/i18n/dictionaries.ts`.
