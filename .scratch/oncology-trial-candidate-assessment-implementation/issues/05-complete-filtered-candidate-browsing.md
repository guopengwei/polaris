# 05 — Make candidate browsing complete and filter before pagination

**What to build:** Replace hidden result caps with complete, server-filtered, deterministically paginated Trial Candidate browsing for every authorized audience.

**Blocked by:** [Contract duplicate legacy presentation paths](04-contract-duplicate-presentation-paths.md)

**Status:** ready-for-agent

- [ ] Define stable pagination and ordering semantics that cannot skip or duplicate candidates between pages.
- [ ] Apply all supported filters before pagination and return total-result and active-filter metadata.
- [ ] Remove hidden top-result truncation from the canonical path.
- [ ] Provide complete empty, loading, failure, end-of-results, and filter-reset UI states.
- [ ] Add tests for large result sets, changing filters, tied order values, authorization, and cross-audience parity.

