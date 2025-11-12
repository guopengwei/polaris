-- Debug script for document 404 issues
-- Replace 'YOUR_DOCUMENT_ID' with the actual document ID that's giving 404

-- 1. Check if the document exists at all
SELECT
  id,
  patientId,
  title,
  status,
  uploadedBy,
  createdAt,
  uploadedAt
FROM documents
WHERE id = 'YOUR_DOCUMENT_ID';

-- 2. Check the most recently uploaded documents
SELECT
  id,
  patientId,
  title,
  status,
  uploadedBy,
  createdAt,
  uploadedAt
FROM documents
ORDER BY createdAt DESC
LIMIT 10;

-- 3. Check for any documents with mismatched patientId and uploadedBy
SELECT
  id,
  patientId,
  uploadedBy,
  title,
  status
FROM documents
WHERE patientId != uploadedBy;
