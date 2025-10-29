# Phase 4 – AI & Document Pipeline Blueprint

## Objectives
- Restore Gemini-powered summarisation and assistant flows with stronger failure isolation, deterministic prompts, and cost-aware caching.
- Harden the encrypted LLM cache to support seamless key rotation and prevent stale prompt reuse across document revisions.
- Refactor document ingestion so uploads stream directly into R2, are validated, chunked, and generate follow-up AI work without breaching worker memory limits.

## Gemini Adapter Architecture
- Runtime entry point lives in `workers/ai/adapters/gemini.ts` with a high-level `generateText` API used by the queue processor.
- Every request flows through:
  1. **Prompt normaliser** – dedupes whitespace, injects document + patient metadata, and emits a fingerprint used by cache + metrics.
  2. **Cache lookup** – consults encrypted cache via `@workers/shared/llm-cache`, respecting namespace + TTL derived from task type.
  3. **Circuit breaker** – aborts external calls when error budgets are exceeded (open/half-open states with jittered retry windows).
  4. **Gemini transport** – performs fetch with retry + timeout policies and surfaces structured errors (429/5xx map to `AiRetriableError`).
  5. **Cost recorder** – tracks estimated tokens + elapsed time and pushes metrics hooks for later ingestion.
- Batching combines prompts with identical model/config signatures to minimise API calls. Responses are de-multiplexed back to individual tasks.
- Integration specs (`tests/gemini-adapter.test.ts`) mock the Gemini transport to assert cache hits, retries, and error propagation.

## Encrypted LLM Cache
- Cache implementation wraps `llm_cache_entries` and stores payloads as JSON envelopes containing `{ version, nonce, ciphertext, authTag, meta }`.
- Keys are supplied through `LLM_CACHE_ENCRYPTION_KEYS` (comma separated `vX:base64`). `LLM_CACHE_ACTIVE_KEY_VERSION` chooses the write key.
- AES-GCM (256-bit) is used for encryption; metadata includes prompt fingerprint, model, and content checksum to detect stale cache hits.
- Rotation workflow:
  - Provision new key, append to env string, set `LLM_CACHE_ACTIVE_KEY_VERSION`.
  - Run `scripts/cache-rotate.ts` (to be implemented) or automated tests to verify both old and new versions decrypt successfully.
  - Retire obsolete keys once expiry horizon passes.
- Tests cover: envelope roundtrip, backward-compat decryption, and failure paths (unknown version, tampered payload).

## Document Ingestion Pipeline
- API worker accepts metadata and assumes the binary already resides in R2; ingestion job retrieves it via streaming APIs.
- Ingestion steps:
  1. **R2 fetch + checksum validation** – stream content, compute checksum, and fail fast if mismatch.
  2. **Adaptive chunking** – convert text (PDF/OCR stubbed for Phase 4) and split into ~2k token segments with overlap. Chunk manifest persisted alongside document insights.
  3. **Insight hydration** – create/update `document_insights` with extracted summary + metadata (in Phase 4 the summary is produced via Gemini).
  4. **AI queue fan-out** – enqueue one AI task per chunk (batched send) plus an aggregate summarisation task referencing manifest IDs.
- Chunk manifest schema lives in `document_insights.insight_metadata` as `{ version, chunks: [{ id, checksum, size, tokenEstimate }] }`.
- End-to-end coverage hits `tests/worker.pipeline.test.ts`, which now uploads fixture content to the in-memory R2 bucket, validates chunk manifests, and asserts the AI worker consumes the enriched payload.

## Testing & Observability
- Integration tests (`tests/worker.pipeline.test.ts`) exercise ingestion + AI queue end-to-end with in-memory R2 and fake Gemini transport.
- Dedicated cache rotation test seeds entries with v1 keys, rotates to v2, and ensures reads succeed across versions.
- Metrics emitted via shared logger and the existing metrics middleware; structured events include breaker state changes and cache hits/misses.
- Follow-up work: integrate with cost-monitor worker (Phase 6) to surface aggregate token spend.
- Run `pnpm test` locally to execute the full suite, or target the new scenarios with `pnpm vitest run tests/llm-cache.test.ts tests/gemini-adapter.test.ts tests/worker.pipeline.test.ts`.
