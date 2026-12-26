-- Money is stored in paise as whole numbers, so no sum ever rounds.

CREATE TABLE accounts (
  id                  text PRIMARY KEY,
  name                text NOT NULL,
  monthly_call_limit  integer NOT NULL CHECK (monthly_call_limit >= 0)
);

CREATE TABLE sessions (
  token_hash  bytea PRIMARY KEY,
  account_id  text NOT NULL REFERENCES accounts (id),
  expires_at  timestamptz NOT NULL
);

CREATE TABLE invoices (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id    text NOT NULL REFERENCES accounts (id),
  number        integer NOT NULL,
  customer      text NOT NULL,
  amount_paise  bigint NOT NULL CHECK (amount_paise > 0),
  due_on        date NOT NULL,
  UNIQUE (account_id, number),
  UNIQUE (account_id, id)
);

-- One row per tool call. The row is both the receipt that stops a repeat and the reading that is billed, so the two
-- can never disagree. `result` is what the first copy answered, and every later copy gets the same answer.
CREATE TABLE tool_calls (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id       text NOT NULL REFERENCES accounts (id),
  idempotency_key  text NOT NULL,
  tool             text NOT NULL,
  arguments_hash   text NOT NULL,
  result           jsonb,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, idempotency_key)
);

-- The month's running total, kept beside the calls so the limit is checked and counted in one statement.
CREATE TABLE monthly_usage (
  account_id  text NOT NULL REFERENCES accounts (id),
  month       date NOT NULL,
  calls       integer NOT NULL CHECK (calls >= 0),
  PRIMARY KEY (account_id, month)
);

-- tool_call_id is unique, so one call can write one payment at most, whatever the code above it does. The invoice is
-- referenced together with its account, so a payment can never point at another account's invoice.
CREATE TABLE payments (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id    text NOT NULL,
  invoice_id    bigint NOT NULL,
  tool_call_id  bigint NOT NULL UNIQUE REFERENCES tool_calls (id),
  amount_paise  bigint NOT NULL CHECK (amount_paise > 0),
  method        text NOT NULL,
  paid_at       timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (account_id, invoice_id) REFERENCES invoices (account_id, id)
);

CREATE INDEX payments_by_invoice ON payments (account_id, invoice_id);
