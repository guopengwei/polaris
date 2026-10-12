# Trials page text hydration warning

Status: needs-triage

Observed after production performance release 2026-10-12, main version
a9abaf8d-7635-4a77-ac8f-5aebed0eee29. A direct navigation and fresh reload of the
managed patient trials page render the completed report and 100 saved candidates
correctly, but console reports React #418 (text mismatch). Root cause and
regression status are not established. The new early-result component is not
rendered for this completed job. Do not change clinical content or restart jobs
to investigate.

First click during deployment requested old trials-BuHKSJzy.js; direct navigation
resolved that asset issue. Subsequent hydration errors came from unchanged
entry.client-DQZNl6kY.js, at 07:25:06 and 07:27:40 UTC. Compare server/client text
in a development build, particularly locale and relative-time formatting.

Separate unrelated primary-checkout UI/i18n changes existed before this task
and were intentionally preserved. Coordinate before editing overlapping files.
