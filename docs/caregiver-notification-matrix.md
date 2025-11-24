# Caregiver Notification Matrix

This document defines all notification events for caregiver relationship management, including triggers, recipients, templates, and priority levels.

## Event Types

### Invitation Events

| Event | Trigger | Recipient(s) | Priority | Template ID |
|-------|---------|--------------|----------|-------------|
| `caregiver.invitation_sent` | Patient invites a caregiver | Caregiver | Normal | `caregiver_invitation_sent` |
| `caregiver.invitation_accepted` | Caregiver accepts invitation | Patient | Normal | `caregiver_invitation_accepted` |
| `caregiver.invitation_declined` | Caregiver declines invitation | Patient | Low | `caregiver_invitation_accepted` |
| `caregiver.invitation_cancelled` | Patient cancels pending invitation | Caregiver | Low | `caregiver_invitation_cancelled` |
| `caregiver.invitation_resent` | Patient resends pending invitation | Caregiver | Normal | `caregiver_invitation_resent` |
| `caregiver.invitation_expired` | Invitation expires (14 days) | Patient, Caregiver | Low | `caregiver_invitation_cancelled` |
| `caregiver.invite_expiring` | Invitation expires in 3 days | Patient | Normal | `caregiver_invitation_resent` |

### Permission Events

| Event | Trigger | Recipient(s) | Priority | Template ID |
|-------|---------|--------------|----------|-------------|
| `caregiver.role_changed` | Patient updates caregiver role (deprecated) | Caregiver | Normal | `caregiver_permission_updated` |
| `caregiver.permission_updated` | Patient changes permission level (View/Manage) | Caregiver | Normal | `caregiver_permission_updated` |
| `caregiver.access_revoked` | Patient revokes caregiver access | Caregiver | High | `caregiver_access_revoked` |

### Manage Access Request Events

| Event | Trigger | Recipient(s) | Priority | Template ID |
|-------|---------|--------------|----------|-------------|
| `caregiver.manage_access_requested` | Caregiver requests manage permissions | Patient | Normal | `manage_access_request_patient` |
| `caregiver.manage_access_approved` | Patient approves manage request | Caregiver | Normal | `caregiver_manage_access_approved` |
| `caregiver.manage_access_denied` | Patient denies manage request | Caregiver | Normal | `caregiver_manage_access_denied` |

## Email Templates

### Template: `caregiver_invitation_sent`
- **Subject:** `{{patientName}} invited you to join their support team`
- **Purpose:** Notify caregiver they've been invited
- **Variables:**
  - `caregiverName`: Caregiver's display name
  - `patientName`: Patient's display name
  - `relationship`: Optional relationship description (e.g., "Family Doctor")
  - `expirationDate`: Formatted expiration date (14 days from sent)
  - `acceptInvitationUrl`: Deep link to accept invitation

### Template: `caregiver_invitation_accepted`
- **Subject:** `{{caregiverName}} accepted your invitation`
- **Purpose:** Confirm caregiver accepted invitation
- **Variables:**
  - `patientName`: Patient's display name
  - `caregiverName`: Caregiver's display name
  - `caregiverEmail`: Caregiver's email
  - `relationship`: Optional relationship description
  - `caregiversUrl`: Link to support team management page

### Template: `caregiver_invitation_cancelled`
- **Subject:** `{{patientName}} cancelled your invitation`
- **Purpose:** Notify caregiver invitation was cancelled
- **Variables:**
  - `caregiverName`: Caregiver's display name
  - `patientName`: Patient's display name

### Template: `caregiver_invitation_resent`
- **Subject:** `Reminder: {{patientName}} invited you to their support team`
- **Purpose:** Remind caregiver of pending invitation
- **Variables:**
  - `caregiverName`: Caregiver's display name
  - `patientName`: Patient's display name
  - `relationship`: Optional relationship description
  - `newExpirationDate`: Updated expiration date (14 days from resent)
  - `acceptInvitationUrl`: Deep link to accept invitation

### Template: `caregiver_permission_updated`
- **Subject:** `Your permissions for {{patientName}} have been updated`
- **Purpose:** Notify caregiver of permission changes
- **Variables:**
  - `caregiverName`: Caregiver's display name
  - `patientName`: Patient's display name
  - `previousPermission`: Old permission level ("View Only" or "Can Manage")
  - `newPermission`: New permission level ("View Only" or "Can Manage")
  - `supportWorkspaceUrl`: Link to support workspace

### Template: `caregiver_access_revoked`
- **Subject:** `Your access to {{patientName}}'s health information has been revoked`
- **Purpose:** Notify caregiver access was revoked
- **Variables:**
  - `caregiverName`: Caregiver's display name
  - `patientName`: Patient's display name

### Template: `manage_access_request_patient`
- **Subject:** `{{caregiverName}} requested manage access`
- **Purpose:** Notify patient of manage access request
- **Variables:**
  - `patientName`: Patient's display name
  - `caregiverName`: Caregiver's display name
  - `caregiverEmail`: Caregiver's email
  - `dashboardUrl`: Link to caregivers page for approval

### Template: `caregiver_manage_access_approved`
- **Subject:** `{{patientName}} approved your manage access request`
- **Purpose:** Confirm manage access was granted
- **Variables:**
  - `caregiverName`: Caregiver's display name
  - `patientName`: Patient's display name
  - `supportWorkspaceUrl`: Link to support workspace

### Template: `caregiver_manage_access_denied`
- **Subject:** `{{patientName}} declined your manage access request`
- **Purpose:** Notify caregiver request was denied
- **Variables:**
  - `caregiverName`: Caregiver's display name
  - `patientName`: Patient's display name
  - `supportWorkspaceUrl`: Link to support workspace

## Implementation Details

### Service Layer

Notifications are sent via `app/lib/services/caregiver-notifications.server.ts` which provides:

- `sendCaregiverNotification()`: Generic notification sender
- Helper functions for each event type:
  - `notifyInvitationSent()`
  - `notifyInvitationAccepted()`
  - `notifyInvitationCancelled()`
  - `notifyInvitationResent()`
  - `notifyPermissionUpdated()`
  - `notifyAccessRevoked()`
  - `notifyManageAccessApproved()`
  - `notifyManageAccessDenied()`

### Integration Points

Notifications are triggered from `/dashboard/caregivers` route actions:

1. **Invite Action** (`invite-caregiver`) → `notifyInvitationSent()`
2. **Resend Action** (`resend-invitation`) → `notifyInvitationResent()`
3. **Update Permission Action** (`update-access-level`) → `notifyPermissionUpdated()`
4. **Revoke Action** (`revoke-access`) → `notifyAccessRevoked()`
5. **Manage Request Response** (`respond-manage-request`) → Already integrated in `support-patient-access.server.ts`

### Delivery Mechanism

- Notifications use the existing email infrastructure (`EmailNotificationService`)
- Emails are queued in `email_notifications` table
- Processed by notification worker
- Priority levels affect processing order
- Failed deliveries are retried with exponential backoff

## Compliance & Audit

### Data Retention

- All notification events are logged to `email_notifications` table
- Delivery status tracked: `pending`, `sent`, `failed`, `cancelled`
- Retry attempts and error messages stored for troubleshooting
- Logs retained per HIPAA compliance requirements (6 years minimum)

### Privacy Considerations

- Notification emails contain minimal PHI:
  - Patient name (necessary for identification)
  - Caregiver name (necessary for identification)
  - Relationship context (optional, user-provided)
- No clinical data or medical details included in notifications
- Deep links use secure tokens for authentication

### User Preferences

- Users can manage notification preferences via account settings
- Email notifications can be disabled per category
- Frequency options: immediate, daily digest, weekly digest, never
- Critical notifications (access revoked) bypass user preferences

## Testing

### Manual Testing Checklist

- [ ] Invitation sent notification arrives within 1 minute
- [ ] Invitation accepted notification arrives within 1 minute
- [ ] Invitation cancelled notification arrives within 1 minute
- [ ] Resend invitation notification arrives within 1 minute
- [ ] Permission updated notification arrives within 1 minute
- [ ] Access revoked notification arrives within 1 minute
- [ ] Manage access approved notification arrives within 1 minute
- [ ] Manage access denied notification arrives within 1 minute

### Automated Testing

- Integration tests for notification service in `app/lib/services/caregiver-notifications.server.test.ts`
- End-to-end tests for caregiver flows with notification verification
- Monitor notification delivery rates and error rates in production

## Future Enhancements

1. **In-App Notifications**
   - Toast/snackbar messages for real-time feedback
   - Notification center with unread count
   - Push notifications for mobile apps

2. **SMS Notifications**
   - Opt-in SMS alerts for critical events
   - Twilio integration for delivery
   - Rate limiting to prevent spam

3. **Webhook Support**
   - Allow third-party integrations to subscribe to events
   - Secure webhook delivery with HMAC signing
   - Retry logic with exponential backoff

4. **Analytics**
   - Track notification open rates
   - Monitor click-through rates for CTAs
   - A/B testing for email templates

## Support & Troubleshooting

### Common Issues

**Issue: Notification not received**
- Check `email_notifications` table for delivery status
- Verify email address is correct in `user` table
- Check spam folder
- Verify notification preferences allow this category

**Issue: Wrong template rendered**
- Check `notificationAudienceMap` in `app/lib/constants/notifications.ts`
- Verify `getTemplateIdForEvent()` mapping in caregiver-notifications.server.ts
- Check template variables match payload

**Issue: Delivery failed**
- Check `lastError` column in `email_notifications` table
- Verify email service credentials in environment variables
- Check notification worker logs for errors

### Monitoring

- **Delivery Rate**: % of notifications successfully delivered within 5 minutes
- **Error Rate**: % of notifications that failed after max retries
- **Latency**: Time from event trigger to successful delivery (p50, p95, p99)
- **Bounce Rate**: % of emails that bounced (invalid address, inbox full, etc.)

---

**Last Updated:** {{ current_date }}
**Owner:** Support FE Pod × Worker Mesh
**Compliance Review:** Pending
