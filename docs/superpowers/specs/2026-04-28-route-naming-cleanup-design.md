# Route Naming Cleanup Design

## Summary

Polaris has confusing page names and paths across patient, caregiver, and
managed patient workflows. The cleanup will replace ambiguous or inconsistent
routes with a domain-based canonical taxonomy, update internal route module
names to match the public URLs, and remove the old confusing paths instead of
keeping compatibility redirects.

## Goals

- Make URLs readable without prior app context.
- Use one vocabulary across route paths, file names, navigation labels, tests,
  and internal helper names.
- Separate user contexts clearly:
  - patient self workspace
  - support team hub
  - support team patient workspace
  - managed patient workspace
- Remove legacy confusing paths completely. Old URLs should not be registered
  as active routes and should fall through to the existing not-found route.
- Reduce future drift by centralizing route path construction in shared helper
  functions.

## Non-Goals

- Do not change database table names, persisted job types, worker queue names,
  analytics event names, or external API endpoint names unless a route module
  import requires it.
- Do not redesign page layouts or introduce new page features.
- Do not preserve old URLs with redirect routes.
- Do not migrate historical emails or notifications already sent with old
  links.

## Canonical Routes

### Patient Self Workspace

Patient-owned dashboard routes remain under `/dashboard`, except unclear
segments are renamed:

| Current path | New path |
| --- | --- |
| `/dashboard/todos` | `/dashboard/tasks` |
| `/dashboard/rnd-contribution` | `/dashboard/research-contribution` |
| `/dashboard/rnd-contribution/receipt/:consentId` | `/dashboard/research-contribution/receipt/:consentId` |
| `/dashboard/data-marketplace` | remove as a route |

Existing clear patient routes stay unchanged:

- `/dashboard`
- `/dashboard/documents`
- `/dashboard/messages`
- `/dashboard/caregivers`
- `/dashboard/timeline`
- `/dashboard/biomarkers`
- `/dashboard/self-reports`
- `/dashboard/explore`
- `/dashboard/guidelines`
- `/dashboard/trials`
- `/dashboard/deep-search`
- `/dashboard/second-opinion`
- `/dashboard/molecular-tumor-board`
- `/dashboard/assistant`
- `/dashboard/billing`

### Support Team Hub

Caregiver-level routes move from ambiguous top-level or singular `caregiver`
paths into `/dashboard/support`.

| Current path | New path |
| --- | --- |
| `/dashboard/caregiver/overview` | `/dashboard/support` |
| `/dashboard/patients` | `/dashboard/support/patients` |
| `/dashboard/todos` for caregiver users | `/dashboard/support/tasks` |
| `/dashboard/messages` for caregiver users | `/dashboard/support/messages` |

The existing `/dashboard/caregiver` route should be removed from the public
route tree. The support hub entry point is `/dashboard/support`.

### Support Team Patient Workspace

Patient workspaces opened by support team members move under
`/dashboard/support/patients/:patientId`.

| Current path | New path |
| --- | --- |
| `/dashboard/caregiver/:patientId` | `/dashboard/support/patients/:patientId` |
| `/dashboard/caregiver/:patientId/tasks` | `/dashboard/support/patients/:patientId/tasks` |
| `/dashboard/caregiver/:patientId/rnd-contribution` | `/dashboard/support/patients/:patientId/research-contribution` |
| `/dashboard/caregiver/:patientId/marketplace` | `/dashboard/support/patients/:patientId/research-contribution` |
| `/dashboard/caregiver/:patientId/rnd-contribution/receipt/:consentId` | `/dashboard/support/patients/:patientId/research-contribution/receipt/:consentId` |
| `/dashboard/caregiver/:patientId/marketplace/receipt/:consentId` | `/dashboard/support/patients/:patientId/research-contribution/receipt/:consentId` |

Other workspace tabs keep their current segment names under the new base:

- documents
- messages
- tasks
- self-reports
- timeline
- biomarkers
- guidelines
- trials
- molecular-tumor-board
- assistant
- deep-search
- second-opinion
- access

### Managed Patient Workspace

Proxy patient routes move to a user-facing name that describes what the support
team member is doing.

| Current path | New path |
| --- | --- |
| `/dashboard/proxy/:proxyPatientId` | `/dashboard/managed-patients/:proxyPatientId` |
| `/dashboard/proxy/:proxyPatientId/settings` | `/dashboard/managed-patients/:proxyPatientId/settings` |
| `/dashboard/proxy/:proxyPatientId/tasks` | `/dashboard/managed-patients/:proxyPatientId/tasks` |

All existing proxy child segments keep their current names under the new base:

- documents
- documents/:documentId
- biomarkers
- timeline
- tasks
- explore
- guidelines
- trials
- trials/:nctId
- deep-search
- second-opinion
- molecular-tumor-board
- self-reports
- assistant
- settings

## Navigation and Copy Rules

- Use "Tasks" everywhere in user-facing navigation. Do not show "Todos".
- Use "Support hub" for the caregiver dashboard entry point.
- Use "People I support" for the caregiver patient list.
- Use "Managed patients" for proxy patients created and managed by a
  caregiver account.
- Use "Research contribution" for R&D contribution and marketplace surfaces.
- Keep clinical tool names unchanged unless the current label is already
  inconsistent with existing product copy.
- Keep labels concise in sidebars and bottom navigation so mobile layout is not
  destabilized.

## Internal Naming Rules

- Rename route modules so file paths reflect canonical public paths where
  React Router's file routing allows it.
- Replace hardcoded path strings in components and route modules with a shared
  route helper module at `app/lib/routes.ts`.
- Route helper names should describe the domain:
  - `patientRoutes`
  - `supportRoutes`
  - `supportPatientRoutes`
  - `managedPatientRoutes`
- Rename support workspace tab ids that currently expose old product terms:
  - `marketplace` becomes `research-contribution`.
- Keep API endpoint paths stable unless they are explicitly user-facing page
  URLs. API changes are out of scope for this cleanup.

## Data Flow and Behavior

- Loaders and actions should keep their existing authorization behavior.
- Caregiver users who reach the dashboard index should land on
  `/dashboard/support` instead of an old caregiver overview path.
- Patient users should continue to use `/dashboard` as their main entry point.
- Managed patient pages should continue to resolve proxy ownership through the
  existing proxy patient service; only the public route base changes.
- Links generated in email notifications and in-app actions must use the new
  canonical helpers.
- Old URLs are intentionally unsupported. They should not redirect.

## Testing Strategy

- Add or update route/navigation tests to assert the canonical paths.
- Update tests that currently expect:
  - `/dashboard/todos`
  - `/dashboard/caregiver/overview`
  - `/dashboard/patients`
  - `/dashboard/caregiver/:patientId`
  - `/dashboard/proxy/:proxyPatientId`
  - `/dashboard/rnd-contribution`
- Run `pnpm exec react-router routes` and verify the old paths are not present.
- Run targeted tests for:
  - proxy settings route
  - caregiver overview and managed patient links
  - patient tool access
  - document route/link components
  - support workspace navigation
- Run `pnpm typecheck` after route file moves.

## Risks and Constraints

- Removing old URLs can break existing bookmarks and links in old emails. This
  is intentional per product direction.
- React Router generated route types will change after file moves. Run
  `pnpm typegen` if generated `+types` imports require regeneration.
- The route tree has multiple places that build URLs manually. Missing one can
  create broken navigation, so the helper module should be introduced early and
  reused broadly.
- Some internal terms such as `caregiver`, `proxy`, and `todo` exist in database
  fields and service names. They should not be renamed as part of this URL and
  page naming cleanup unless required by TypeScript imports.

## Acceptance Criteria

- Public navigation uses only the new canonical paths.
- Route module paths and names match the canonical route taxonomy as closely as
  the framework allows.
- Old confusing public paths are not registered in `react-router routes`.
- User-facing copy no longer uses "Todos", "Proxy Patients", "Marketplace", or
  "R&D Contribution" for the affected navigation surfaces.
- Tests and typechecking pass after the migration.
