# Support Workspace Training Guide

## Table of Contents
1. [Overview](#overview)
2. [Getting Started](#getting-started)
3. [Support Queue](#support-queue)
4. [Patient Workspace](#patient-workspace)
5. [Managing Caregivers](#managing-caregivers)
6. [Audit Trail & Activity](#audit-trail--activity)
7. [Best Practices](#best-practices)
8. [Troubleshooting](#troubleshooting)
9. [FAQs](#faqs)

---

## Overview

### What is the Support Workspace?

The Support Workspace is a centralized platform for support team members to efficiently manage patient interactions, review documents, communicate via messages, track tasks, and manage access permissions—all from a single, intelligent interface.

### Key Benefits

- **Prioritized Queue:** See patients who need attention first, based on unread messages, overdue tasks, and pending actions
- **Consolidated View:** Access all patient information (summary, documents, messages, tasks, permissions) in one tabbed workspace
- **Complete Audit Trail:** Every action is logged for compliance and transparency
- **Efficient Workflows:** Canned responses, bulk actions, and keyboard shortcuts streamline repetitive tasks

### Who Should Use This Guide?

- Support team members (caregivers)
- Support team managers
- Patient advocates
- Healthcare coordinators

---

## Getting Started

### Accessing the Support Workspace

1. Log in to Polaris with your support team credentials
2. Navigate to **Dashboard > Support** from the main menu
3. You'll see the **Support Queue** - your command center

### First-Time Setup

**Set Your Preferences:**
- Timezone: Ensure your timezone is correct for accurate timestamps
- Notification preferences: Choose email/in-app notification settings
- Queue filters: Customize default queue filters (optional)

**Familiarize Yourself with the Layout:**
- **Left sidebar:** Navigation and filters
- **Center:** Patient queue or workspace content
- **Right panel (optional):** Quick actions and context

---

## Support Queue

### Understanding the Queue

The Support Queue shows all patients you have access to, ordered by priority. Patients needing immediate attention appear at the top.

**Attention Signals:**

| Badge | Meaning | Priority |
|-------|---------|----------|
| 🔴 **Unread Message** | Patient sent a new message | High |
| ⚠️ **Overdue Task** | A task passed its due date | High |
| 📅 **Task Due Soon** | Task due within 48 hours | Medium |
| 📄 **New Document** | Recently uploaded document needs review | Medium |
| 👤 **Pending Invite** | Caregiver invitation not yet accepted | Low |

### Queue Filters

Use filters to focus on specific patient subsets:

- **Unread:** Only patients with unread messages
- **High Priority:** Patients flagged as critical
- **Pending Invites:** Patients with outstanding invitation requests
- **Custom:** Create your own filter combinations

**Quick Filter Example:**
```
Filter: Unread + Overdue Tasks
Result: Patients with both unread messages AND overdue tasks
```

### Patient Cards

Each patient card shows:
- **Name & Diagnosis:** Patient identity and primary condition
- **Attention Badges:** Visual indicators of what needs attention
- **Last Activity:** When you last interacted with this patient
- **Quick Actions:** One-click access to common tasks

**Clicking a patient card opens the Patient Workspace.**

---

## Patient Workspace

### Tabbed Layout

The Patient Workspace has 5 tabs:

1. **Summary** - Overview of patient status
2. **Documents** - Document library and previews
3. **Messages** - Secure messaging thread
4. **Tasks** - Kanban-style task board
5. **Access** - Permission management and audit log

### 1. Summary Tab

**What You'll See:**
- Latest guideline analysis or second opinion report
- Recent documents (3 most recent)
- Open tasks (up to 5)
- Unread messages count
- Quick links to other tabs

**Use Case:**
Get a 30-second overview of patient status before diving into specifics.

---

### 2. Documents Tab

**Features:**
- **Document Library:** View all uploaded documents with status badges
- **Interactive Preview:** Click to open full document preview with AI summary
- **AI Extraction:** Review and approve AI-extracted data
- **Internal Notes:** Add private notes visible only to support team
- **Quick Actions:** Mark as ready, flag for follow-up

**Workflow:**

1. **Review New Document**
   - Click document card to open preview
   - Review AI-generated summary
   - Check extracted biomarkers and dates
   - Add internal notes if needed

2. **Approve AI Extraction**
   - Review extracted data for accuracy
   - Click **"Approve AI extraction"** button
   - Document status changes to "Ready"

3. **Flag for Follow-Up**
   - If something looks wrong, click **"Flag for follow-up"**
   - Add note explaining what needs attention
   - Document status changes to "Needs Follow-Up"

**Internal Notes:**
- Only visible to support team members
- Use to share context or flag concerns
- Timestamped and attributed to author

---

### 3. Messages Tab

**Features:**
- **Full Thread History:** See entire conversation with patient
- **Canned Responses:** 4 pre-written templates for common scenarios
- **Auto-Read Sync:** Messages automatically marked as read when viewed
- **Secure Delivery:** HIPAA-compliant messaging

**Canned Responses:**

1. **Follow-up Needed:** Ask for more details
2. **Documents Reviewed:** Confirm receipt and review
3. **Appointment Reminder:** Remind about upcoming appointment
4. **Thank You:** Acknowledge patient's message

**Sending a Message:**

1. Navigate to Messages tab
2. (Optional) Select canned response from dropdown
3. Edit message as needed
4. Click **Send**
5. Message delivered instantly, patient notified via email

**Best Practices:**
- Always read message history before responding
- Use canned responses to save time, but personalize them
- Keep messages professional and empathetic
- For urgent matters, consider calling the patient

---

### 4. Tasks Tab

**Features:**
- **Kanban Board:** Visual task management (To Do → In Progress → Done)
- **Drag & Drop:** Move tasks between columns
- **Inline Editing:** Update task details without opening drawer
- **Detail Drawer:** Full task view with activity log and attachments
- **Due Dates & Priorities:** Keep track of deadlines

**Task Columns:**

- **To Do:** Not yet started
- **In Progress:** Currently working on
- **Done:** Completed

**Creating a Task:**

1. Click **"+ Add task"** button
2. Enter task title (e.g., "Schedule follow-up appointment")
3. Set priority (Low/Normal/High)
4. Set due date (optional)
5. Assign to self or another team member
6. Click **Create**

**Managing Tasks:**

- **Move:** Drag task card to different column
- **Edit:** Click task to open detail drawer
- **Update Priority:** Change badge color (green/yellow/red)
- **Add Notes:** Use activity log to add context
- **Attach Files:** Upload supporting documents (coming soon)

**Activity Log:**
- Every task change is logged automatically
- See who did what and when
- Useful for handoffs and accountability

---

### 5. Access Tab

**Features:**
- **Your Permission Level:** See your own access (View Only vs. Can Manage)
- **Support Team List:** All caregivers with access to this patient
- **Recent Activity:** Audit log of all workspace actions
- **Request Elevation:** Ask patient to upgrade your permissions

**Permission Levels:**

| Level | Can View | Can Upload Docs | Can Send Messages | Can Manage Tasks |
|-------|----------|-----------------|-------------------|------------------|
| **View Only** | ✅ | ❌ | ❌ | ❌ |
| **Can Manage** | ✅ | ✅ | ✅ | ✅ |

**Requesting Manage Access:**

If you only have View Only access but need to take actions:

1. Go to **Access** tab
2. Click **"Request manage access"** button
3. Patient receives notification
4. Patient can approve/deny from their caregivers page
5. You'll receive email when decision is made

**Audit Trail:**

The "Recent Activity" section shows:
- Who viewed what and when
- Document uploads and approvals
- Messages sent
- Tasks created/updated
- Permission changes

**Filters:**
- **Timeframe:** Last 24h, 7d, 30d, or all time
- **Resource Type:** Filter by documents, messages, tasks, etc.

---

## Managing Caregivers

### Patient Perspective (from /dashboard/caregivers)

Patients can manage their support team from **Dashboard > Caregivers**.

**Features:**
- **Invite New Caregivers:** Send invitation by email
- **Manage Permissions:** Switch between View Only and Can Manage
- **Revoke Access:** Remove caregiver immediately
- **View Activity:** See what caregivers have been doing

**Invitation Flow:**

1. Patient clicks **"Invite caregiver"**
2. Enters email address and chooses permission level
3. System sends invitation email
4. Caregiver clicks link in email
5. Caregiver accepts invitation
6. Patient receives confirmation email

**Permission Management:**

- Patients can upgrade or downgrade permissions anytime
- Changes take effect immediately
- Caregiver receives email notification of change

**Revoke Access:**

1. Patient clicks **"Revoke access"** next to caregiver
2. Confirmation dialog appears
3. Patient confirms revocation
4. Access removed immediately
5. Caregiver receives notification email

---

## Audit Trail & Activity

### Why Audit Logs Matter

All actions in the support workspace are logged for:
- **Compliance:** HIPAA requires audit trails
- **Transparency:** Patients can see who accessed their data
- **Accountability:** Team members know their actions are tracked
- **Security:** Detect unauthorized access attempts

### What Gets Logged?

**Workspace Navigation:**
- Viewed summary, documents, messages, tasks, or access tab

**Document Actions:**
- Viewed document
- Uploaded document
- Approved AI extraction
- Flagged document for follow-up
- Added internal note

**Message Actions:**
- Sent message
- Marked messages as read

**Task Actions:**
- Created task
- Updated task (title, priority, due date, assignee)
- Moved task between columns
- Deleted task

**Permission Actions:**
- Updated permissions (View Only ↔ Can Manage)
- Requested manage access
- Approved/denied manage access request
- Invited caregiver
- Revoked caregiver access

### Reading Audit Entries

Each audit entry shows:
- **Description:** Human-readable summary (e.g., "Viewed document: Lab Results")
- **Actor:** Who performed the action
- **Timestamp:** When it happened (relative time)
- **Role Badge:** Actor's role (Support Team, Patient, Admin)

**Example:**
```
Viewed document: MRI Scan Report
John Smith • 2 hours ago • Support Team
```

---

## Best Practices

### For Support Team Members

#### Daily Workflow
1. **Start of Day:**
   - Check support queue for high-priority patients
   - Address unread messages first
   - Review overdue tasks

2. **During the Day:**
   - Keep queue open in one browser tab
   - Use canned responses to save time
   - Move tasks to "In Progress" when you start them
   - Add internal notes for context

3. **End of Day:**
   - Move completed tasks to "Done"
   - Clear unread messages
   - Flag any blockers for tomorrow

#### Communication Tips
- **Be Empathetic:** Patients are often stressed or scared
- **Be Clear:** Avoid medical jargon, explain next steps
- **Be Timely:** Respond to messages within 24 hours (ideally <4 hours)
- **Be Professional:** All communication is audited and may be reviewed

#### Task Management Tips
- **Break Down Large Tasks:** Instead of "Help patient with treatment," create specific subtasks
- **Set Realistic Due Dates:** Better to under-promise and over-deliver
- **Update Progress:** Move tasks through columns as you work
- **Document Blockers:** If stuck, add a note explaining why

### For Support Team Managers

#### Monitoring Team Performance
- Review audit logs to ensure timely responses
- Check task completion rates
- Monitor message response times
- Identify patterns in patient needs

#### Quality Assurance
- Spot-check message threads for professionalism
- Review internal notes for completeness
- Ensure tasks are properly closed out
- Verify AI extraction approvals are accurate

---

## Troubleshooting

### Common Issues

#### "I can't send messages or create tasks"
**Cause:** You have View Only access.
**Solution:** Click "Request manage access" in the Access tab. Wait for patient approval.

#### "The queue is empty but I know I have patients"
**Cause:** Queue filters may be too restrictive.
**Solution:** Clear all filters and refresh the page.

#### "I don't see a patient I should have access to"
**Cause:** Patient may have revoked your access, or invitation not yet accepted.
**Solution:** Check your email for pending invitations. If access was revoked, contact the patient.

#### "Document preview won't load"
**Cause:** Network issue or document processing in progress.
**Solution:** Refresh the page. If issue persists, contact support.

#### "I made a mistake in a message"
**Cause:** Messages cannot be edited or deleted (by design for audit trail).
**Solution:** Send a follow-up message clarifying. All messages are timestamped and logged.

### Getting Help

**Technical Issues:**
- Email: support@polaris.com
- Slack: #polaris-support
- Phone: 1-800-XXX-XXXX (M-F 9am-5pm EST)

**Feature Requests:**
- Submit via feedback form in app (Help → Send Feedback)
- Discuss in monthly team meetings

---

## FAQs

### General

**Q: Can patients see the same information I see?**
A: No. Patients see a different dashboard with patient-centric features. They can see their own documents, messages, and tasks, but not internal notes or full audit logs.

**Q: How long are audit logs retained?**
A: Audit logs are retained indefinitely for compliance purposes.

**Q: Can I export patient data?**
A: Yes, administrators can export data via the admin panel. Regular support team members do not have export permissions.

### Permissions

**Q: What's the difference between View Only and Can Manage?**
A: **View Only** lets you see everything but not take actions. **Can Manage** lets you upload documents, send messages, and manage tasks.

**Q: Can I request access to a patient I'm not connected to?**
A: No. Patients must invite you first. Contact the patient or ask an administrator to facilitate the introduction.

**Q: How long does it take for permission changes to take effect?**
A: Immediately. If you're upgraded from View Only to Can Manage, refresh the page to see new actions.

### Documents

**Q: What document formats are supported?**
A: PDF, JPEG, PNG, TIFF. Word docs and Excel files must be converted to PDF first.

**Q: How accurate is the AI extraction?**
A: Very accurate for standard medical documents (lab reports, imaging reports). Always review before approving.

**Q: What if the AI extraction is wrong?**
A: Flag the document for follow-up and add a note explaining the error. Our team will manually review and retrain the AI.

### Messages

**Q: Are messages encrypted?**
A: Yes. All messages are encrypted in transit (HTTPS) and at rest (AES-256).

**Q: Can patients see if I've read their message?**
A: No. Read receipts are not visible to patients.

**Q: Can I message patients outside the platform?**
A: No. All communication must happen within Polaris for HIPAA compliance.

### Tasks

**Q: Can I assign tasks to other team members?**
A: Yes, if they have access to the same patient.

**Q: What happens when a task is overdue?**
A: The patient moves to the top of the queue with an "Overdue Task" badge. You'll also receive an email reminder.

**Q: Can I delete tasks?**
A: Yes, but deletions are logged in the audit trail.

---

## Quick Reference Card

### Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Open queue | `g` then `q` |
| Next patient | `j` |
| Previous patient | `k` |
| Open summary | `1` |
| Open documents | `2` |
| Open messages | `3` |
| Open tasks | `4` |
| Open access | `5` |
| Search patients | `/` |

### Common Workflows

**Respond to Unread Message:**
1. Queue → Click patient with "Unread Message" badge
2. Messages tab → Read message
3. (Optional) Select canned response
4. Type/edit reply → Send

**Review & Approve Document:**
1. Queue → Click patient with "New Document" badge
2. Documents tab → Click document
3. Review AI summary → Check extracted data
4. Approve AI extraction → Close preview

**Create Task for Patient:**
1. Open patient workspace
2. Tasks tab → "+ Add task"
3. Enter details → Set priority/due date
4. Create → Task appears in "To Do" column

---

## Version History

- **v1.0** (Dec 2024) - Initial release with queue, workspace, and audit trail
- **v1.1** (Coming Soon) - Attachment support for tasks, bulk actions

---

## Feedback & Improvements

We're constantly improving the Support Workspace based on your feedback!

**Share Your Thoughts:**
- In-app: Help → Send Feedback
- Email: product@polaris.com
- Monthly surveys

**Join the Beta Program:**
Test new features before general release. Email beta@polaris.com to join.

---

*Last Updated: December 2024*
