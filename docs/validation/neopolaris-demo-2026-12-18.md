# NeoPolaris hosted demo · 18 December 2026 UTC

The [private launch](neopolaris-private-2026-12-18.md) superseded this demo.
The shared profiles below are no longer served on NeoPolaris.

The first v2 deployment went live at [neopolaris.dpath.ai](https://neopolaris.dpath.ai)
at 06:27 UTC, December 17 Pacific time. This password-protected installation
uses shared synthetic profiles. Participants can switch into any demo role.
Keep real patient records and identifying information out of the demo.

The deployment used the local working tree on `codex/polaris-v2` with
uncommitted changes based on `9af749c81e102bd9f5c57f3f17c87029c555dd14`.
The base commit alone cannot reproduce this build. Wrangler 4.125.0 deployed
the three production bundles directly. Cloudflare reported one active version
at 100% for each Worker.

| Worker | Active version | Local bundle SHA-256 |
| --- | --- | --- |
| polaris-workflows | `21abb880-8462-47ae-be93-168f737228d2` | `9bba88789068bd900e74960f26153370f9ecb112d846622f4569baceeb25684c` |
| polaris-web | `eebd830a-2b76-48bd-9c19-6cea3a6f3531` | `261e6b8da6f89b00a998a3354d415e8f69ab2214f6f439f453a31d0368887a08` |
| polaris-ops | `6384775c-55b7-4da2-b787-4cdb1acb671c` | `81ad8b4d3c88ec73e3bd145c57d0d2c21ba2a67da912f7ca45ae0af8acc7c44b` |

## Installation

- V1 remained on `polaris.dpath.ai` with `polaris-app` unchanged. V2 Web
  received its own custom domain. No v1 records, identities, secrets or jobs
  were transferred. Staging was untouched.
- The new D1 database `polaris-v2-production-db` uses
  `POLARIS_V2_PRODUCTION_DATABASE_ID=21a473f4-af38-4506-9ee2-f9cabb705b55`.
  All 59 files through `0058_invitation_membership.sql` applied. The first
  comparison found comments retained in two trigger bodies by remote D1.
  After changing the remote comparison to replay intact SQL files, all
  424 definitions matched exactly. Local replay still uses Wrangler's splitter.
- Six pinned fonts were uploaded to `polaris-v2-production-storage`.
  The deployment registered three Workflows, the notification queue
  `polaris-v2-production-notifications`, its `-dead` queue, and the
  five-minute Ops schedule. Use the [deployment runbook](../operations/deployment.md#care-space-v2)
  for subsequent changes.

## Live checks

HTTPS returned 401 without credentials. A fresh mobile Chromium session
authenticated, found 11 demo profiles, signed in as Mei and opened Care Plan,
Circle, Records, Insights and Today. Sign-out returned to the profile chooser.
The live check did not create sample messages, uploads, payments or clinical
follow-ups. Those workflows have separate [local evidence](care-space-local-2026-12-17.md).

## Hosted walkthrough with synthetic data

After the initial smoke test, we populated Mei through the hosted v2 demo.
The reports and visits use fictional dates. The audit trail shows when the
entries were actually added. Ari was left untouched.

1. Choose **Mei** at [NeoPolaris](https://neopolaris.dpath.ai/). In **Care Plan**,
   choose July 2026 in the visit calendar. Compare cycles 9 through 11 with the
   treatment history. The calendar contains 28 visits across 15 months.
2. In **Records**, open **Compare extracted values**. Each row links to a
   source. All 12 reports were confirmed, including the February surgical
   pathology and the December labs. **Insights** has a simulated guide.
   A browser download of its PDF succeeded.
3. In **Today**, compare a private check-in with a reply from Nora. In
   **Circle**, look for the recital conversation and Friday's studio coverage.
   Seven tasks included open, accepted and completed examples at setup.
4. Return to the profile chooser and select **Kai** or **Lin**. Open Mei from
   the inbox. Either helper can accept the dumpling request while it remains
   open. Both saw the family thread. Neither saw Mei's private journal or
   nursing replies. Lin's private caregiver entry stayed out of Mei's view.

Nora replied to two reports, Uma inspected the December original and replied,
and Sam claimed the entrance-access task. These three staff drills used
one-hour approvals expiring around 07:42 UTC on December 18. Family access is
independent of those approvals. Switching demo profiles changes the session
in other tabs in the same browser. Use separate browser profiles for a
simultaneous demonstration.
