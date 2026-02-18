# TDD: Secure Messaging Overhaul

| Status        | Implemented |
| :---          | :--- |
| **Author(s)** | Codex |
| **Created**   | 2026-02-11 |
| **Updated**   | 2026-02-11 |

## 1. Introduction
The messaging system in Polaris provides a secure, HIPAA-compliant way for patients and caregivers to communicate. This overhaul addresses performance issues, improves real-time responsiveness, and enhances user control over their conversations.

### 1.1 Goals
* Improve real-time responsiveness through a lightweight polling mechanism.
* Enhance user control with message archiving and deletion capabilities.
* Provide reliable notifications via automated email alerts.
* Improve readability by sorting messages chronologically (oldest first).
* Refactor UI components into a modular, maintainable architecture.

### 1.2 Non-Goals
* Implementing WebSockets (we prefer lightweight HTTP polling for simplicity and edge compatibility).
* Adding end-to-end encryption (data is already encrypted at rest and in transit).

## 2. Proposed Solution
1. **Lightweight Polling**: Implement a dedicated API endpoint (`/api/messages?poll=true`) that returns updated thread IDs and total unread counts since a given timestamp.
2. **Modular Components**: Refactor the messaging UI into specialized components in `app/components/messaging/redesign/`.
3. **Enhanced Backend Services**: Add server-side support for archiving, deletion, and email notification triggers.
4. **Chronological Sorting**: Update queries and UI to display messages from oldest to newest.

## 3. Detailed Design

### 3.1 Polling Mechanism
The `useMessagePolling` hook triggers a request to `/api/messages?poll=true&since=<timestamp>` every 20 seconds.
- If updates are detected, the UI triggers a revalidation to fetch fresh data.
- The `getThreadUpdates` service query is optimized to hit only the `messageThreads` table without expensive joins.

### 3.2 UI Architecture
- `ConversationLayout`: Responsive split-pane wrapper handling mobile/desktop transitions.
- `ConversationSidebar`: Manages the list of active/archived conversations with filters and avatars.
- `ConversationView`: Handles the display and interaction within a single conversation (sticky header, message list).
- `MessageList`: Renders chronological message history with grouping and date separators.
- `MessageBubble`: Renders individual messages with status indicators (sent, delivered, read) and tail styling.
- `MessageComposer`: Handles message input with auto-expansion, character limits, and attachment placeholders.

### 3.3 Backend Services
- `toggleThreadArchive`: Allows users to move threads to/from an archived state.
- `deleteMessage`: Supports soft-deletion of messages.
- `queueMessageNotification`: Generates `emailNotifications` records when a new message is sent, respecting the recipient's preferences.

## 4. Considerations

### 4.1 Security
- All messaging operations are protected by explicit authorization guards (`requireUser`).
- Soft-deletion preserves data for audit trails while removing it from the user's view.
- PII is handled according to established PHI guidelines.

### 4.2 Performance
- Polling is designed to be extremely lightweight to minimize impact on database and worker resources.
- Messages are fetched with pagination support (limit/offset).

### 4.3 Cost
- Polling increases request volume but is offset by the lightweight nature of the queries.
- Email notifications utilize the existing notification worker infrastructure.

## 5. Migration Strategy
- The database schema already supports the necessary columns (`archivedByPatient`, `archivedByCaregiver`, `deletedAt`).
- Existing messages will be sorted chronologically in the new UI automatically.

## 6. Alternatives Considered
- **WebSockets/Server-Sent Events**: Rejected due to complexity and potential issues with edge runtime persistence. Polling provides a simpler, reliable alternative for our use case.
