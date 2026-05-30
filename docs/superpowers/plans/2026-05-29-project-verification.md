# Project Verification and Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run full project verification (typegen, typecheck, lint, build, test), fix all issues, and commit changes.

**Architecture:** Iterative verification and fixing using project scripts defined in `package.json`.

**Tech Stack:** pnpm, TypeScript, Biome, Vitest, React Router (v7/remix).

---

### Task 1: Type Generation

**Files:**
- Modify: Auto-generated files (e.g., `worker-configuration.d.ts`, `.react-router/types/**/*`)

- [ ] **Step 1: Run typegen**

Run: `pnpm typegen`
Expected: Success. If it fails, diagnose and fix.

- [ ] **Step 2: Commit generated types (if changed)**

```bash
git add worker-configuration.d.ts .react-router/
git commit -m "chore: update generated types" || echo "No changes to commit"
```

### Task 2: Linting and Typechecking

**Files:**
- Modify: Any files with linting or typing issues.

- [ ] **Step 1: Run lint (Biome + TSC)**

Run: `pnpm lint`
Expected: Success.

- [ ] **Step 2: Fix linting issues (if any)**

If `pnpm lint` fails due to Biome, run: `pnpm run lint:fix`.
If it still fails, fix manually.

- [ ] **Step 3: Fix typechecking issues (if any)**

If `pnpm typecheck` (part of `pnpm lint`) fails, fix the TypeScript errors in the reported files.

- [ ] **Step 4: Verify lint/typecheck passes**

Run: `pnpm lint`
Expected: PASS

- [ ] **Step 5: Commit fixes**

```bash
git add .
git commit -m "fix: resolve linting and typechecking issues" || echo "No changes to commit"
```

### Task 3: Building the Project

**Files:**
- Modify: Any files causing build failures.

- [ ] **Step 1: Run build**

Run: `pnpm build`
Expected: Success.

- [ ] **Step 2: Fix build issues (if any)**

Diagnose and fix any errors reported by the React Router build process.

- [ ] **Step 3: Verify build passes**

Run: `pnpm build`
Expected: PASS

- [ ] **Step 4: Commit fixes**

```bash
git add .
git commit -m "fix: resolve build issues" || echo "No changes to commit"
```

### Task 4: Running Tests

**Files:**
- Modify: Any files causing test failures or the tests themselves if they are outdated.

- [ ] **Step 1: Run tests**

Run: `pnpm test`
Expected: Success.

- [ ] **Step 2: Fix test failures (if any)**

Diagnose and fix any failing test cases. Use `systematic-debugging` if needed.

- [ ] **Step 3: Verify tests pass**

Run: `pnpm test`
Expected: ALL PASS

- [ ] **Step 4: Commit fixes**

```bash
git add .
git commit -m "fix: resolve test failures" || echo "No changes to commit"
```

### Task 5: Final Verification and Wrap-up

- [ ] **Step 1: Run full sequence one last time**

Run: `pnpm typegen && pnpm lint && pnpm build && pnpm test`
Expected: ALL PASS

- [ ] **Step 2: Final commit and status check**

```bash
git status
git add .
git commit -m "chore: final project verification and cleanup" || echo "No changes to commit"
```
