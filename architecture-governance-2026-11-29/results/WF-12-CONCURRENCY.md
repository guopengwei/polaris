# Document queue concurrency

Author: integrator. Independent review: logging agent. Base 7e092c51a33f51e2673e4ca8d5f7d23b45a57e14. Implementation 8999bd2e2e2599726c2148cd97c9853c433e3ef3. Integrated 01963f1017d432f443dbb34fc80bcfbb2b8be703.

The document queue now imports runWithConcurrencyLimit from the existing bounded-concurrency module. Its only Worker-local caller was handleQueue. The duplicate implementation was removed. Queue-specific limit normalization, failure handling, acknowledgment and retry stay with handleQueue.

Four baseline suites passed 19 tests. The new fixture also passed before the migration. All five suites then passed 20 tests, including an empty batch, out-of-order completion, peak concurrency of two, one deferred delivery retried and three successful deliveries acknowledged. Typecheck initially identified an unsupported test-only Promise API. Its replacement uses the project's supported Promise constructor. The revised fixture and pre-commit TypeScript passed. The integration branch repeated the queue fixture using the upgraded dependencies. Independent review found the existing normalized limit and cursor semantics preserved.

Revert the implementation commit to restore the former queue-local helper. No stored data or message shape changed.
