-- Local synthetic fixture. The harness supplies an atomic SQLite transaction.
-- A unique index rejects duplicate keys even when both rows have the same owner.
CREATE UNIQUE INDEX account_provider_account_probe ON account(providerId, accountId);
-- This rehearsal supports the two provider configurations implemented by Polaris.
CREATE TEMP TABLE auth_identity_check (ok INTEGER NOT NULL CHECK (ok = 1));
INSERT INTO auth_identity_check SELECT NOT EXISTS (
  SELECT 1 FROM account WHERE providerId NOT IN ('google', 'credential')
  OR (providerId = 'credential' AND (accountId <> userId OR (issuer IS NOT NULL AND issuer <> 'local:credential')))
  OR (providerId = 'google' AND issuer IS NOT NULL AND issuer <> 'https://accounts.google.com')
  OR length(trim(accountId)) = 0 OR length(trim(userId)) = 0
);
DROP TABLE auth_identity_check;

CREATE TABLE account_next (
  id TEXT PRIMARY KEY NOT NULL,
  issuer TEXT,
  accountId TEXT NOT NULL,
  providerId TEXT NOT NULL,
  userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  accessToken TEXT,
  refreshToken TEXT,
  idToken TEXT,
  accessTokenExpiresAt INTEGER,
  refreshTokenExpiresAt INTEGER,
  scope TEXT,
  password TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);
INSERT INTO account_next (
  id, issuer, accountId, providerId, userId, accessToken, refreshToken, idToken, accessTokenExpiresAt, refreshTokenExpiresAt, scope, password, createdAt, updatedAt
) SELECT
  id, issuer, accountId, providerId, userId, accessToken, refreshToken, idToken, accessTokenExpiresAt, refreshTokenExpiresAt, scope, password, createdAt, updatedAt
FROM account;
DROP TABLE account;
ALTER TABLE account_next RENAME TO account;
CREATE INDEX account_userId_idx ON account(userId);
CREATE UNIQUE INDEX account_providerId_accountId_uidx ON account(providerId, accountId);
