# Missing translations (frontend hardcoded strings)

Scan scope: `app/routes/**/*.tsx`, `app/components/**/*.tsx`, `app/root.tsx`,
`app/entry.server.tsx` (excluding `app/lib/i18n/**`).

Scan heuristic:
- JSX text nodes containing human-readable text
- JSX string literal props for: `title`, `placeholder`, `alt`, `label`,
  `description`, `aria-label`, `ariaLabel`
- `toast.*("...")` string-literal calls

## Outstanding

No issues found in the current scan.
