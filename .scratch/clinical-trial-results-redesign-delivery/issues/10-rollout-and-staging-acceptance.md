# 10 — Add the rollout boundary and complete staging acceptance

**What to build:** Place the redesigned Clinical Trial Results Experience
behind a narrowly scoped activation boundary, complete repository and browser
verification, deploy it safely to staging, and record rollback and acceptance
evidence without activating production.

**Blocked by:** 09 — Harden responsive, accessible, and localized behavior

**Status:** blocked by 09

- [x] The presentation can be enabled independently of matching, assessment,
      worker, payment, queue, and other analysis-report behavior.
- [x] Disabling the presentation boundary restores the prior trial result
      viewer without rewriting stored Trial Candidate Assessments or Legacy
      Assessments.
- [x] Focused shared-experience, presentation, route-access, filtering,
      execution-state, export, localization, and accessibility suites pass.
- [x] Repository lint, typecheck, full test, build, D1-write, and migration
      verification gates pass or any unrelated pre-existing failure is
      reproduced and reported separately.
- [ ] Desktop and mobile browser QA is completed for every state required by
      the specification, including light, dark, and RTL presentation.
- [x] Print preview and generated PDF are inspected for hierarchy, warnings,
      links, and page breaks.
- [x] Staging is deployed using the repository runbook with the intended app,
      bindings, and activation value verified from the immutable version.
- [ ] Staging patient, managed-patient, and support paths show the same clinical
      content and their correct permitted actions.
- [x] A fresh staging rerun proves prior-result preservation and atomic
      replacement against one Patient Snapshot.
- [x] Staging evidence includes screenshots, immutable version identifiers,
      focused failure-injection results, and a documented rollback check.
- [x] Repository push, staging release, and production release are reported as
      separate outcomes.
- [x] Production remains unchanged pending explicit approval after staging
      acceptance.
