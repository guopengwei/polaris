# Voice Dictation for Self-Reports Design

Date: 2026-06-01
Status: Approved for implementation planning

## Context

Polaris currently lets patients upload files in My records and manually enter
symptom notes in the self-reports screen. The first voice feature should be
dictation capture for self-reports, not live visit recording.

The Gemini Live API supports low-latency real-time audio over WebSocket, input
and output transcription, voice activity behavior, multilingual interactions,
and function/tool use. Google recommends browser clients use backend-minted
ephemeral tokens instead of long-lived API keys. Audio-only Live API sessions
also have session and connection limits, so this design keeps the first version
short-lived and scoped to a single dictation draft.

References:

- Gemini Live API overview:
  https://ai.google.dev/gemini-api/docs/live-api
- Ephemeral tokens:
  https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens
- Session management:
  https://ai.google.dev/gemini-api/docs/live-api/session-management

Current Polaris surfaces:

- Patient self-report route:
  `app/routes/dashboard/self-reports.tsx`
- Self-report validation:
  `app/lib/validations/patient-insights.ts`
- Self-report persistence:
  `app/lib/services/patient-dashboard.server.ts`
- Patient context snapshot refresh:
  `app/lib/services/patient-context.server.ts`
- Document upload surface, for contrast:
  `app/components/documents/document-upload-panel.tsx`

## Decisions

- Scope: dictation capture only.
- Entry point: inside the existing self-report dialog.
- Persistence: draft for review; no autosave.
- Privacy: do not store raw audio or raw transcript by default.
- Language: follow the user's Polaris language from day one.
- Live API approach: client-to-Gemini Live with Polaris-issued ephemeral tokens.

## Goals

1. Let a patient speak a symptom or health update instead of typing it.
2. Convert speech into editable self-report fields:
   `category`, `symptom`, `severity`, `recordedAt`, and `notes`.
3. Preserve the current self-report save path so reviewed notes continue to
   refresh the patient context snapshot and assistant context.
4. Keep manual entry available at all times.
5. Avoid storing unreviewed speech artifacts.

## Non-Goals

- Visit-length recording and summarization.
- Storing audio files.
- Storing raw transcript history.
- Replacing the document upload pipeline.
- Creating a new medical-record type for voice notes.
- Letting the model diagnose, triage, or recommend treatment during dictation.

## User Experience

The existing Add note dialog gains a microphone button near the notes field.
The manual form remains the primary fallback and works exactly as it does today.

Dialog states:

- Idle: manual fields are editable.
- Listening: microphone is active; the user can stop or cancel.
- Drafting: speech capture has ended and Polaris is creating field values.
- Ready for review: fields are populated and marked as generated from speech.
- Error: a localized error is shown and manual input remains available.

The save button remains the only persistence action. If the generated draft is
wrong, the patient can edit it, clear it, or close the dialog without saving.

## Architecture

Voice dictation is an enhancement of the self-report flow.

1. The patient opens the Add note dialog.
2. The patient taps the mic button.
3. The browser requests a one-use Live API token from Polaris.
4. The browser opens a Gemini Live session directly with the ephemeral token.
5. The Live session captures short speech and returns transcript text.
6. The browser sends the transcript to Polaris for structured draft generation.
7. Polaris returns a validation-compatible draft object.
8. The dialog fills the existing form fields.
9. The patient reviews and saves through the current self-report action.

The only durable record is the reviewed self-report created by
`createSelfReportEntry`.

## Backend API

### `POST /api/voice/live-token`

Creates a short-lived, one-use Gemini Live ephemeral token for authenticated
patient users.

Behavior:

- Requires `requireUser`.
- Allows patient role only for the first version.
- Uses the effective Polaris AI language for the token constraints or response
  instructions.
- Creates a one-use token with a short new-session window.
- Locks Live connection constraints to the selected Live model and
  transcription-focused config. If the installed SDK cannot express those
  constraints, use the raw provisioning endpoint rather than issuing an
  unconstrained browser token.
- Never returns the long-lived Gemini API key.
- Applies rate limiting suitable for repeated mic retries.

### `POST /api/self-reports/draft-from-transcript`

Converts temporary transcript text into a self-report draft.

Input:

```json
{
  "transcript": "string",
  "recordedAtFallback": "YYYY-MM-DD"
}
```

Output:

```json
{
  "category": "symptom",
  "symptom": "Fatigue",
  "severity": "moderate",
  "recordedAt": "2026-06-01",
  "notes": "I felt unusually tired after treatment today."
}
```

Rules:

- Require authentication and patient role.
- Use the user's effective Polaris language.
- Do not persist the transcript.
- Do not infer facts the patient did not say.
- Normalize only into the existing schema.
- Clamp `symptom` to 120 characters.
- Clamp `notes` to 2000 characters.
- Return `severity` only as `none`, `mild`, `moderate`, `severe`, `critical`,
  or `null`.
- Default `recordedAt` to the provided fallback date unless speech clearly
  states another date.

## Client Modules

### Self-Report Dialog

`SelfReportEntryDialog` owns the visible states and form field population.
It should remain small enough to understand by extracting dictation mechanics
into a dedicated hook or component.

Expected local additions:

- Mic button with accessible label.
- Listening status and timer.
- Stop and cancel controls.
- Generated-from-speech indicator.
- Error message region using existing toast and inline patterns.

### Voice Dictation Hook

Add a focused client helper, for example
`app/hooks/use-voice-dictation.ts`, that handles:

- microphone permission request;
- ephemeral token fetch;
- Gemini Live connection lifecycle;
- start, stop, cancel, and cleanup;
- transcript collection;
- disconnect handling;
- browser capability errors.

The hook should expose a small state machine instead of leaking Gemini SDK
events into the route component.

## Prompt Boundaries

Live transcription instructions:

- Transcribe the patient's speech.
- Do not answer medical questions.
- Do not diagnose.
- Do not triage.
- Do not give treatment advice.
- Keep the transcript in the user's spoken language when possible.

Draft structuring instructions:

- Produce only the requested self-report fields.
- Preserve the patient's wording in `notes`.
- Normalize category and severity conservatively.
- Do not add symptoms, causes, diagnoses, urgency, or clinical interpretation
  that the patient did not state.
- If the speech is unclear, put the usable text in `notes` and leave uncertain
  fields null or generic.

## Privacy And Safety

Default privacy behavior:

- Raw audio is never stored.
- Raw transcript is not stored by default.
- Generated drafts are not autosaved.
- The transcript is sent to Polaris only for immediate structuring.
- Only the reviewed self-report is persisted after Save.

Safety behavior:

- Dictation must not become a conversational medical advisor.
- Urgent language such as trouble breathing, chest pain, severe bleeding, or
  signs of an emergency should trigger a localized reminder to contact emergency
  services or the care team as appropriate.
- The reminder does not block saving and does not rewrite the patient's note.

## Error Handling

- Microphone denied: show a localized message and keep manual entry active.
- Token creation failed: show a localized retry/manual-entry message.
- Live connection failed: stop listening, clean up media tracks, keep manual
  entry active.
- Live disconnect after partial transcript: keep partial text only in component
  memory and let the patient retry or use it as a draft.
- Draft structuring failed: place the transcript into the notes field in memory,
  if available, and require normal review and Save.
- Validation failed after draft: surface existing field errors; do not autosave.

## Localization

New UI copy belongs under `dashboard.selfReports.dialog` in every supported
locale. The first implementation must include coverage that fails when any
locale is missing the new dictation keys.

The dictation language should follow the same effective-language resolution
used by other AI features. The draft response should use the user's selected
language for user-visible text.

## Data Model

No database schema change is required for the first version.

The reviewed self-report continues to use `patient_self_reports`. The existing
`metadata` column remains available for a future provenance flag, but the first
version does not need to persist dictation provenance.

## Testing Plan

Server tests:

- Auth and role checks for the token route.
- Token route does not expose the long-lived Gemini key.
- Draft route rejects empty transcript.
- Draft route clamps long `symptom` and `notes`.
- Draft route only returns allowed severity values.
- Draft route does not call self-report persistence.

Client tests:

- Mic button starts dictation state.
- Stop transitions to drafting.
- Successful draft populates fields but does not submit.
- Cancel clears in-memory dictation artifacts.
- Permission/token/connection errors preserve manual form entry.
- Existing manual save behavior still works.

Integration tests:

- Saving a voice-generated draft still uses the current self-report action.
- Patient context snapshot refresh remains tied to final Save, not draft
  creation.
- i18n audit covers new dictation keys.

## Implementation Notes

- Use the existing `@google/genai` dependency for browser Live API use when it
  exposes the needed Live and token APIs. If not, isolate raw WebSocket and
  token provisioning calls in the voice dictation helper modules.
- Keep the Live session short and single-purpose; no session resumption is
  needed for dictation MVP.
- Hide the mic affordance when environment configuration for Live API tokens is
  absent.
- Keep all fallbacks local to the dialog so manual self-reporting never regresses.
