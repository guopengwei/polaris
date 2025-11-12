# Debugging Document 404 Errors

## Problem
Clicking "View details" on a recently uploaded document results in a 404 error.

## Root Cause
The document detail page queries for a document that matches **both**:
- `documents.id = documentId` (from URL parameter)
- `documents.patientId = user.id` (from authenticated session)

If either condition fails, you get a 404.

## Diagnostic Steps

### 1. Check Server Logs
After reproducing the 404, check your Cloudflare Workers logs (or local dev console) for these messages:

```
[getPatientDocumentDetail] No document found
```

This log will show:
- `documentId`: The ID from the URL
- `patientId`: The user ID from your session

If you also see:

```
[getPatientDocumentDetail] Document exists but patientId mismatch
```

This means the document exists but belongs to a different patient. The log will show:
- `requestedPatientId`: Your current user ID
- `actualPatientId`: The patient ID stored in the document
- `uploadedBy`: Who uploaded the document
- `status`: Current document status

### 2. Check the Browser Network Tab

1. Open DevTools → Network tab
2. Reproduce the issue by clicking "View details"
3. Look for the failed request to `/dashboard/documents/{documentId}`
4. Check the Request Headers to see what document ID is being requested
5. Note the document ID from the URL

### 3. Query the Database

Use the included debug SQL script to check the database state:

```bash
# For local development
pnpm wrangler d1 execute DB --local --file=debug-document-404.sql

# For production
pnpm wrangler d1 execute DB --remote --file=debug-document-404.sql
```

Replace `'YOUR_DOCUMENT_ID'` in the SQL file with the actual document ID from step 2.

This will show:
- Whether the document exists at all
- The document's `patientId` vs `uploadedBy` fields
- Recent uploads for comparison

### 4. Check Browser Console

Look for any React Query cache warnings or errors that might indicate stale data.

## Common Causes & Fixes

### Cause 1: Patient ID Mismatch
**Symptom**: Document exists but has wrong `patientId`

**Fix**: Check the upload flow. The document should be created with:
```typescript
patientId: user.id  // Same as uploadedBy
```

**Location**: `app/lib/services/document-storage.server.ts:160`

### Cause 2: Multiple User Accounts
**Symptom**: You're logged in as a different user than who uploaded

**Fix**:
1. Check which user is currently logged in
2. Verify this matches the user who uploaded the document
3. If you have multiple accounts, make sure you're using the correct one

### Cause 3: Session/Auth Issues
**Symptom**: `user.id` changes between upload and viewing

**Fix**:
1. Check for authentication middleware issues
2. Verify session persistence
3. Check if `requireUser()` is returning consistent user data

**Location**: `app/middlewares/auth-guard.ts`

### Cause 4: Cache Staleness
**Symptom**: Document list shows stale data

**Fix**:
1. Clear React Query cache
2. Hard refresh the page (Cmd+Shift+R or Ctrl+Shift+R)
3. Check if `refetchDocuments()` is being called after upload

**Location**: `app/components/documents/documents-client.tsx:77-80`

### Cause 5: Database Batch Failure
**Symptom**: Document doesn't exist in database at all

**Fix**:
1. Check upload error logs for batch operation failures
2. Verify D1 database connection
3. Check for transaction rollbacks

**Location**: `app/lib/services/document-storage.server.ts:157-210`

## Quick Test

To quickly test if this is a patient ID mismatch issue:

1. Upload a document
2. Note the document ID from the success response (check Network tab → POST `/api/documents` → Response)
3. Query the database for that document:
   ```sql
   SELECT id, patientId, uploadedBy FROM documents WHERE id = 'YOUR_DOC_ID';
   ```
4. Compare `patientId` with your current user ID (from session)
5. If they don't match, you've found the issue

## Monitoring

After the debugging logs are deployed, you can monitor for this issue by watching for:

```
[getPatientDocumentDetail] Document exists but patientId mismatch
```

This will help identify if this is a systemic issue affecting multiple users.

## Additional Resources

- Document Upload Flow: `app/lib/services/document-storage.server.ts`
- Document Detail Page: `app/routes/dashboard/documents.$documentId.tsx`
- Documents API: `app/routes/api/documents.ts`
- Patient Access Control: `app/lib/services/patient-access.server.ts`
