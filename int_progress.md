# Internationalization Progress Report

## Summary

This report outlines the progress of the internationalization (i18n) effort for the Polaris web application. The goal is to translate all user-facing strings to support multiple languages.

## Completed Work

The following pages and components have been fully internationalized:

- **`app/routes/not-found.tsx`**: The "Not Found" page that is displayed for 404 errors.
- **`app/routes/todos.tsx`**: The main "Tasks" page.
- **`app/components/todos/`**: All components related to the "Tasks" feature, including filters, forms, and list items.
- **`app/routes/dashboard/layout.tsx`**: The main layout for the authenticated user dashboard.
- **`app/components/user-nav.tsx`**: The user navigation dropdown in the main header.
- **`app/routes/dashboard/index.tsx`**: The main patient dashboard overview page.
- **`app/routes/dashboard/caregiver.tsx`**: The main caregiver dashboard overview page.
- **`app/routes/dashboard/documents/index.tsx`**: The documents list page for patients.
- **`app/routes/dashboard/documents.$documentId.tsx`**: The document detail page.
- **`app/routes/dashboard/messages.tsx`**: The secure messaging workspace for patients and caregivers.
- **`app/routes/dashboard/caregivers.tsx`**: The Support Team management page (invites, permissions, revocations).
- **`app/routes/dashboard/patients.tsx`**: The caregiver’s patients view with active/pending lists and actions.
- **`app/routes/dashboard/timeline.tsx`**: The patient health timeline with filtering, views, export, and print.
- **`app/routes/dashboard/trials.tsx`**: Clinical Trial Discovery wizard (eligibility, filters, shareable summary).
- **`app/routes/dashboard/biomarkers.tsx`**: Biomarker tracking (table/cards, filter, add-reading dialog, assistant summary).
- **`app/routes/dashboard/guidelines.tsx`**: Guideline analysis overview with stats, info sections, and actions.
- **`app/routes/dashboard/trials.tsx`**: Clinical Trial Discovery wizard (eligibility, filters, shareable summary).
- **`app/routes/dashboard/self-reports.tsx`**: Patient self-reported notes (list, filter, add-note dialog, assistant summary).
- **`app/routes/dashboard/data-marketplace.tsx`**: Data contribution marketplace (campaigns, consent cockpit, rewards, exports, batches, tips).

For each of these files, the following steps were taken:
1.  Hardcoded strings were identified.
2.  New keys were added to the translation dictionaries in `app/lib/i18n/dictionaries.ts`.
3.  The code was updated to use the `useTranslations` hook to display the translated strings.

## Remaining Work

The following pages and components still need to be internationalized:

- **Dashboard Pages**:
    - ~~`app/routes/dashboard/assistant.tsx`~~ (done)
    - ~~`app/routes/dashboard/messages.tsx`~~ (done)
    - ~~`app/routes/dashboard/caregivers.tsx`~~ (done)
    - ~~`app/routes/dashboard/patients.tsx`~~ (done)
    - ~~`app/routes/dashboard/biomarkers.tsx`~~ (done)
    - ~~`app/routes/dashboard/data-marketplace.tsx`~~ (done)
    - ~~`app/routes/dashboard/guidelines.tsx`~~ (done)
    - ~~`app/routes/dashboard/self-reports.tsx`~~ (done)
    - ~~`app/routes/dashboard/timeline.tsx`~~ (done)
    - ~~`app/routes/dashboard/trials.tsx`~~ (done)
- **Settings Pages**:
    - ~~`app/routes/settings/account.tsx`~~ (done)
    - ~~`app/routes/settings/appearance.tsx`~~ (done)
    - ~~`app/routes/settings/connections.tsx`~~ (done)
    - ~~`app/routes/settings/email-notifications.tsx`~~ (done)
    - ~~`app/routes/settings/layout.tsx`~~ (inherited from layout; titles wired)
    - ~~`app/routes/settings/notifications.tsx`~~ (done)
    - ~~`app/routes/settings/password.tsx`~~ (done)
    - ~~`app/routes/settings/sessions.tsx`~~ (done)
- **Admin Pages**:
    - `app/routes/admin/dashboard.tsx`
    - `app/routes/admin/layout.tsx`
    - `app/routes/admin/users/index.tsx`

## Next Steps

The next step is to continue with the internationalization of the remaining dashboard pages. Given the large number of files, it is recommended to proceed one feature at a time.

Notes on Assistant Page i18n (dashboard/assistant.tsx):
- Added `dashboard.assistant` translation blocks to `app/lib/i18n/dictionaries.ts` for all locales. English copy is used as placeholders where translations are not yet available.
- Removed the temporary local fallback from the component; it now reads `useTranslations().dashboard.assistant!` directly.
- Localized UI text: hero title/description, sidebar labels, empty states, header labels (updated time, messages count), input placeholder, toast messages, and stats badges (online/idle, prompts/responses/flagged, latest doc, next event).
- Breadcrumb continues to use the layout translator hook.

Notes on Messages Page i18n (dashboard/messages.tsx):
- Added `dashboard.messages` translation blocks to `app/lib/i18n/dictionaries.ts` for all locales (English copy as placeholder where needed).
- Wired the route to `useTranslations().dashboard.messages!` and updated the breadcrumb to accept the layout translator.
- Localized UI text: page title/description (role-aware), thread list title, empty states, selection prompt, message input label/placeholder/shortcut hint, send button aria-label, and toast/live-region messages.

Notes on Caregivers Page i18n (dashboard/caregivers.tsx):
- Added `dashboard.caregivers` translation blocks to `app/lib/i18n/dictionaries.ts` for all locales (English placeholders for now).
- Wired the route to `useTranslations().dashboard.caregivers!` and updated the breadcrumb to accept the layout translator.
- Localized UI text: header title/description (name-aware), invite section (labels, placeholders, button), empty state, section headers with counts (active/pending/revoked), access permissions labels/descriptions, edit toggle label and aria, meta timestamps (Invited/Accepted/Revoked), revoke button, and toasts. Fallback kept for rare missing keys.

Notes on Patients Page i18n (dashboard/patients.tsx):
- Added `dashboard.patients` translation blocks to `app/lib/i18n/dictionaries.ts` for all locales (English placeholders for now).
- Route now uses `useTranslations().dashboard.patients!` with breadcrumb integrated into layout translator.
    - Localized UI: header title/description (name-aware), empty state, Active/Pending sections with counts/descriptions, relationship prefix, status badges, meta timestamps, and action buttons (Message, Accept Invitation). Includes fallback for the pending-label in relative date.

Notes on Timeline Page i18n (dashboard/timeline.tsx):
- Added `dashboard.timeline` translations (en + placeholders for other locales): header, filter and view labels, showing count template, actions (print/export), empty state, group label for unscheduled events, event source tag, and CSV header labels.
- Refactored helper functions to accept translated labels directly (no globals):
  - `groupTimelineEvents(events, unscheduledLabel)`
  - `buildTimelineCsv(events, headers)`
- Wired the route to `useTranslations().dashboard.timeline!` and updated the breadcrumb to accept the layout translator.

Notes on Trials Page i18n (dashboard/trials.tsx):
- Added `dashboard.trials` translations (en + placeholders): empty state, wizard steps, hero, eligibility section (labels, info box, badges), filters section (headers, actions, filter groups, card labels, empty state), share section (headers, actions, info box, selected list label, preview/ready labels, placeholder), and toast messages.
- Breadcrumb updated to accept the layout translator; UI wired to `useTranslations().dashboard.trials!` across steps.

Notes on Guidelines Page i18n (dashboard/guidelines.tsx):
- Added `dashboard.guidelines` translations (en + placeholders): empty state, page header, badge/updated text, progress ring labels/captions, summary chips, “How this works” section (text, badges), actions (ask assistant + toast, review docs), and guideline cards (alignment score/label, status pending, section titles, updated time).
- Wired the route to `useTranslations().dashboard.guidelines!` and updated breadcrumb to accept the layout translator.
- Refactored helper UI to accept translated templates (e.g., counts, scores, phases). Server action responses no longer hardcode messages; the client shows localized fallbacks.

Notes on Data Marketplace Page i18n (dashboard/data-marketplace.tsx):
- Added `dashboard.marketplace` translations (en + placeholders) for header, empty state, safety/protection sections, campaigns list, consent cockpit (ledgers/exports/batches), and tips.
- Wired the route to `useTranslations().dashboard.marketplace!`; breadcrumb updated to accept translator.
- Localized UI: hero title/desc (name-aware), matches badge, three-step safety bullets, protection title/desc/badges and assistant help, campaigns title/description, consent badges + labels, reward ledger labels and empty states, exports labels, payment batches headers, and tips entries.

Notes on Settings i18n (settings/*):
- Menu localized in `app/components/settings/settings-menu.tsx` using `dashboard.settings.menu` keys.
- Page shells wired with localized titles/descriptions via `useTranslations().dashboard.settings!.pages.*`:
  - Account (`app/routes/settings/account.tsx`): title blocks and labels
  - Appearance (`app/routes/settings/appearance.tsx`): title/description
  - Connections (`app/routes/settings/connections.tsx`): title/description
  - Notifications (`app/routes/settings/notifications.tsx`): form labels, cadence/channel labels, timezone note, save/saving
  - Email Notifications (`app/routes/settings/email-notifications.tsx`): enable label/description, frequency label/options (incl. Never), helper texts, digest time label/help, categories names/descriptions, save/saving. Added full scaffolding across all locales under `settings.pages.email`.
  - Password (`app/routes/settings/password.tsx`): titles and descriptions; added concrete string fallbacks for `SettingRow.description` to satisfy TS types
  - Sessions (`app/routes/settings/sessions.tsx`): title/description
- Strong typing: added explicit type annotation for marketplace translator to resolve lingering TS inference issues.
