# 01 — Introduce the versioned Trial Candidate Assessment boundary

**What to build:** Establish the smallest end-to-end versioned assessment path: accept a synthetic Patient Snapshot, create and persist a Trial Candidate Assessment package, and read it back through a disabled non-production boundary. Keep all legacy assessment behavior unchanged.

**Blocked by:** Nothing

**Status:** ready-for-agent

- [ ] Define a versioned assessment envelope with stable identifiers for the Patient Snapshot, assessment, creation time, and assessment contract version.
- [ ] Persist and retrieve the envelope without depending on legacy score fields.
- [ ] Expose the retrieved package through a typed read boundary that is unavailable to ordinary production users.
- [ ] Preserve existing assessment creation and rendering behavior when the new boundary is disabled.
- [ ] Add focused tests for version validation, persistence round trips, disabled-gate behavior, and legacy non-regression.

