-- D1 serializes this migration with account writes. Preserve the issuer key
-- so old and patched Workers can serve traffic during a rolling deployment.
CREATE TABLE auth_identity_cutover_guard (
  valid INTEGER NOT NULL CHECK (valid = 1)
);
--> statement-breakpoint
INSERT INTO auth_identity_cutover_guard
SELECT NOT EXISTS (
  SELECT 1 FROM account AS a
  LEFT JOIN user AS u ON u.id = a.userId
  WHERE u.id IS NULL OR length(trim(a.accountId)) = 0
    OR a.providerId NOT IN ('credential', 'google')
    OR (a.providerId = 'credential' AND (a.issuer <> 'local:credential' OR a.accountId <> a.userId))
    OR (a.providerId = 'google' AND a.issuer <> 'https://accounts.google.com')
);
--> statement-breakpoint
CREATE UNIQUE INDEX account_providerId_accountId_uidx ON account(providerId, accountId);
--> statement-breakpoint
DROP TABLE auth_identity_cutover_guard;
