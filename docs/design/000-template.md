# TDD: [Title]

| Status        | Draft / Under Review / Accepted / Implemented / Deprecated |
| :---          | :--- |
| **Author(s)** | [Your Name] |
| **Created**   | YYYY-MM-DD |
| **Updated**   | YYYY-MM-DD |

## 1. Introduction
*Briefly describe the feature or change. What problem are we solving?*

### 1.1 Goals
*   Goal 1
*   Goal 2

### 1.2 Non-Goals
*   What are we explicitly NOT doing?

## 2. Proposed Solution
*High-level summary of the approach.*

## 3. Detailed Design

### 3.1 Architecture Changes
*Diagrams (Mermaid) or descriptions of how this fits into the existing system.*

### 3.2 Data Model
*Schema changes, new tables, JSON structures.*

```typescript
// Example Interface
interface NewEntity {
  id: string;
  createdAt: Date;
}
```

### 3.3 API / Interface
*New endpoints, function signatures, or component props.*

### 3.4 Logic / Algorithms
*Flowcharts or pseudocode for complex logic.*

## 4. Considerations

### 4.1 Security
*Auth checks, PII handling, data sanitization.*

### 4.2 Performance
*Database indexing, caching strategies, latency implications.*

### 4.3 Scalability
*How does this handle 10x or 100x growth?*

### 4.4 Cost
*Impact on D1, R2, or AI token usage.*

## 5. Migration Strategy
*How do we roll this out? Database migrations, feature flags, backfilling data?*

## 6. Alternatives Considered
*What other approaches did you evaluate and why were they rejected?*
