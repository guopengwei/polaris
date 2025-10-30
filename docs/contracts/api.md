# API Worker Contracts

## `POST /v1/documents`
- **Purpose:** Register a document metadata record and enqueue a processing job.
- **Auth:** Session cookie (Better Auth) – enforced upstream by app worker.
- **Request Body:**
  ```json
  {
    "patientId": "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
    "title": "Oncology Report",
    "documentType": "clinical_report",
    "storageKey": "documents/patient-1/report.pdf",
    "checksum": "2f7f3b61c8e34d0098f28fda6a914a32",
    "contentType": "application/pdf",
    "sizeBytes": 2048,
    "priority": "standard",
    "uploadedBy": "F9CgW4v5USKvUNTIGBiafa6xrgDjaOhS",
    "metadata": { "notes": "Initial upload" }
  }
  ```
- **Response:** `201 Created`
  ```json
  {
    "documentId": "a6cc9cdd-0fb0-4f19-9628-1b099476d56e",
    "jobId": "cf64b9b3-51e7-4963-b50e-29ded0a254ec",
    "status": "queued"
  }
  ```
- **Side Effects:**
  - Inserts into `documents` and `document_processing_jobs`.
  - Publishes a `DocumentQueueMessage` to the `polaris-documents` queue via `DOCUMENT_QUEUE`.

## `GET /v1/documents/:id`
- **Purpose:** Return the latest document metadata, job status, and enriched insight payloads.
- **Auth:** Session cookie (Better Auth).
- **Response:** `200 OK`
  ```json
  {
    "document": {
      "id": "a6cc9cdd-0fb0-4f19-9628-1b099476d56e",
      "status": "ready",
      "priority": "standard",
      "metadata": { "notes": "Initial upload" },
      "uploadedAt": 1761724270
    },
    "latestJob": {
      "id": "cf64b9b3-51e7-4963-b50e-29ded0a254ec",
      "status": "completed",
      "attempts": 1,
      "completedAt": 1761724280
    },
    "insight": {
      "summary": "Processed Oncology Report (application/pdf)",
      "insightMetadata": {
        "checksum": "2f7f3b61c8e34d0098f28fda6a914a32",
        "storageKey": "documents/patient-1/report.pdf",
        "priority": "standard"
      }
    }
  }
  ```
- **Error Codes:**
  - `404` when the document id is not found.
  - `403` bubbled from auth layer for unauthorised access.

## `POST /v1/assistant/aggregate`
- **Purpose:** Schedule an AI aggregation task (e.g., contextual summary refresh).
- **Request Body:**
  ```json
  {
    "patientId": "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
    "taskType": "document_summary",
    "priority": "interactive",
    "documentIds": ["a6cc9cdd-0fb0-4f19-9628-1b099476d56e"],
    "metadata": { "trigger": "ingestion" }
  }
  ```
- **Response:** `202 Accepted`
  ```json
  {
    "taskId": "46157fca-ae62-4d98-a2e1-8746d8248f3f",
    "status": "queued"
  }
  ```
- **Idempotency:** Optional field `idempotencyKey` prevents duplicate tasks per patient in the current window.
- **Side Effects:**
  - Inserts (or reuses) a record in `ai_tasks`.
  - Publishes an `AiQueueMessage` to `polaris-ai-tasks` via `AI_QUEUE`.

## `POST /v1/payments/batches`
- **Purpose:** Aggregate pending reward ledger entries into a payout batch and enqueue reconciliation.
- **Request Body:**
  ```json
  {
    "campaignId": "campaign_001",
    "submittedBy": "F9CgW4v5USKvUNTIGBiafa6xrgDjaOhS",
    "processor": "tango"
  }
  ```
- **Response:** `201 Created`
  ```json
  {
    "batchId": "ce0f4a72-0e7a-4d1d-9583-6e70c7db5e5c",
    "queued": true,
    "itemCount": 12
  }
  ```
- **Fallback:** Returns `200 OK` with `{ "status": "noop", "queued": false, "itemCount": 0 }` when no pending ledger entries exist.
- **Side Effects:**
  - Writes a `payment_batches` record and corresponding `payment_batch_items` within a D1 transaction.
  - Publishes a `PaymentQueueMessage` to `polaris-payments` via `PAYMENT_QUEUE` when configured; emits a structured log if the binding is absent.
  - Records Analytics metrics under `payments.batch_created` along with queue telemetry.

## Queue Message Schemas
- **`DocumentQueueMessage`**
  ```json
  {
    "version": 1,
    "jobId": "cf64b9b3-51e7-4963-b50e-29ded0a254ec",
    "documentId": "a6cc9cdd-0fb0-4f19-9628-1b099476d56e",
    "patientId": "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
    "storageKey": "documents/patient-1/report.pdf",
    "checksum": "2f7f3b61c8e34d0098f28fda6a914a32",
    "contentType": "application/pdf",
    "sizeBytes": 2048,
    "priority": "standard",
    "traceId": "83bcf98f-4680-4906-a673-574035c8e3d1",
    "queuedAt": 1761724270000,
    "metadata": {
      "title": "Oncology Report",
      "uploadedBy": "F9CgW4v5USKvUNTIGBiafa6xrgDjaOhS"
    }
  }
  ```
- **`AiQueueMessage`**
  ```json
  {
    "version": 1,
    "taskId": "46157fca-ae62-4d98-a2e1-8746d8248f3f",
    "patientId": "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
    "taskType": "document_summary",
    "priority": "interactive",
    "documentIds": ["a6cc9cdd-0fb0-4f19-9628-1b099476d56e"],
    "payload": {
      "metadata": { "trigger": "ingestion" }
    },
    "traceId": "1d6ddd94-622f-4d55-8f9d-1b044d0c4ea0",
    "queuedAt": 1761724280000
  }
  ```
- **`PaymentQueueMessage`**
  ```json
  {
    "version": 1,
    "batchId": "ce0f4a72-0e7a-4d1d-9583-6e70c7db5e5c",
    "processor": "tango",
    "submittedBy": "F9CgW4v5USKvUNTIGBiafa6xrgDjaOhS",
    "metadata": {
      "campaignId": "campaign_001",
      "itemCount": 12
    },
    "traceId": "83bcf98f-4680-4906-a673-574035c8e3d1",
    "queuedAt": 1761724270000
  }
  ```
- **`ReminderQueueMessage`**
  ```json
  {
    "version": 1,
    "deliveryId": "rem_delivery_123",
    "scheduleId": "rem_sched_daily_digest",
    "patientId": "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
    "cadence": "daily",
    "channels": ["email"],
    "scheduledFor": 1761724800,
    "metadata": {
      "template": "daily_digest_v1"
    }
  }
  ```

## Health Endpoints
- `GET /health` (API) – returns queue bindings and DB readiness markers.
- `GET /health` (Document) – includes the latest queued job ids.
- `GET /health` (AI) – returns pending AI task identifiers.
- `GET /health` (Notifications) – exposes queue binding status and the next reminder schedule evaluation timestamp.
