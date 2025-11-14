# Logging Standards

This document outlines the logging standards for the Polaris codebase to ensure consistent, structured, and production-ready logging practices.

## Overview

- **Server-side code**: Use structured logging with proper context
- **Client-side code**: Console statements are acceptable for debugging but avoid sensitive data
- **Production**: No `console.*` statements should remain in production server code

## Server-Side Logging

### Workers (Cloudflare Workers)

Workers have access to structured loggers via the context:

```typescript
// Good ✅
context.logger.info("Document uploaded", {
  documentId,
  patientId,
  sizeBytes: file.size,
});

context.logger.error("Failed to process document", {
  documentId,
  error: error instanceof Error ? error.message : String(error),
  traceId: context.traceId,
});

// Bad ❌
console.log("Document uploaded");
console.error("Failed to process document", error);
```

### Application Routes (Remix)

For server-side routes and loaders:

```typescript
// For critical errors that need monitoring
import { reportError } from "~/lib/utils/error-reporting.server";

reportError("Failed to send email", error, {
  operation: "sendVerificationEmail",
  userId: user.id,
});

// For development-only logging
if (isDevelopment) {
  console.log("Debug info:", data);
}
```

### Error Handling

Always provide context when logging errors:

```typescript
// Good ✅
logger.error("Database query failed", {
  query: "getPatientDocuments",
  patientId,
  error: error instanceof Error ? error.message : String(error),
  stack: error instanceof Error ? error.stack : undefined,
});

// Bad ❌
console.error(error);
```

## Logging Levels

### info
- Successful operations
- Important state changes
- Key milestones in workflows

```typescript
logger.info("Payment processed successfully", {
  batchId,
  amount,
  recipientCount,
});
```

### warn
- Recoverable errors
- Degraded functionality
- Validation failures
- Retryable operations

```typescript
logger.warn("Failed to parse JSON field", {
  field: "document.metadata",
  error: error.message,
});
```

### error
- Unrecoverable errors
- System failures
- Data integrity issues
- Security events

```typescript
logger.error("Document processing failed", {
  documentId,
  error: error.message,
  deterministic: true,
});
```

## Context Information

Always include relevant context in log messages:

### Required Context
- **traceId**: For request correlation
- **userId** or **patientId**: For user-specific operations
- **timestamp**: Usually auto-added by logger

### Optional Context
- **operation**: Name of the function/operation
- **duration**: For performance monitoring
- **metadata**: Additional relevant data

```typescript
logger.info("API request completed", {
  traceId,
  method: request.method,
  path: request.url,
  statusCode: response.status,
  durationMs: Date.now() - startTime,
  userId,
});
```

## Security Considerations

### Never Log
- Passwords or credentials
- API keys or tokens
- Full credit card numbers
- Social security numbers
- Full medical records (log IDs instead)

### Sanitize Before Logging
```typescript
// Good ✅
logger.info("User authenticated", {
  userId: user.id,
  email: user.email.replace(/(?<=.{2}).*(?=@)/, "***"),
});

// Bad ❌
logger.info("User data", { user }); // May contain sensitive fields
```

## Client-Side Logging

For React components and client-side code:

```typescript
// Acceptable for development debugging
console.log("Component rendered", { props });

// Use structured approach for errors
console.error("Failed to upload file", {
  fileName: file.name,
  error: error.message,
});

// Remove before production or wrap in development check
if (import.meta.env.DEV) {
  console.log("Debug data:", data);
}
```

## Migration Checklist

When removing console statements:

1. ✅ Identify the log level (info, warn, error)
2. ✅ Add relevant context (userId, operation, etc.)
3. ✅ Use appropriate logger (context.logger or reportError)
4. ✅ Ensure sensitive data is not logged
5. ✅ For client-side, consider if logging is necessary

## Examples

### Before (Bad)
```typescript
try {
  const result = await processDocument(doc);
  console.log("Done");
} catch (error) {
  console.error(error);
}
```

### After (Good)
```typescript
try {
  const result = await processDocument(doc);
  logger.info("Document processed successfully", {
    documentId: doc.id,
    patientId: doc.patientId,
    processingDurationMs: result.duration,
  });
} catch (error) {
  logger.error("Document processing failed", {
    documentId: doc.id,
    error: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
  throw error; // Re-throw if appropriate
}
```

## Future Improvements

Consider integrating with external monitoring services:

- **Sentry**: For error tracking and alerting
- **Datadog**: For logs aggregation and metrics
- **LogDNA/Logtail**: For centralized logging
- **Cloudflare Analytics**: Already available for Workers

Update `reportError` utility to send to these services when implemented.
