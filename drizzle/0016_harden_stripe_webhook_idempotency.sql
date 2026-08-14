DROP TABLE IF EXISTS __stripe_session_dedupe_guard;

CREATE TABLE __stripe_session_dedupe_guard (
  ok INTEGER NOT NULL CHECK (ok = 1)
);

INSERT INTO __stripe_session_dedupe_guard (ok)
SELECT CASE
  WHEN EXISTS (
    SELECT 1
    FROM credit_transactions
    WHERE stripe_session_id IS NOT NULL
    GROUP BY stripe_session_id
    HAVING COUNT(*) > 1
  ) THEN 0
  ELSE 1
END;

DROP TABLE __stripe_session_dedupe_guard;

CREATE UNIQUE INDEX IF NOT EXISTS credit_transactions_stripe_session_unique
  ON credit_transactions (stripe_session_id)
  WHERE stripe_session_id IS NOT NULL;
