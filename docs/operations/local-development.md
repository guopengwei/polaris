# Local Development Setup

## 1. Install Dependencies

```bash
pnpm install
```

## 2. Environment Variables

Generate the development variables:

```bash
pnpm env:generate
cp .dev.vars.example .dev.vars
```

## 3. Database

Apply migrations to the local D1 instance:

```bash
pnpm db:apply
```

## 4. Start Server

```bash
pnpm dev
```

This starts the React Router dev server and the Worker runtime locally.
