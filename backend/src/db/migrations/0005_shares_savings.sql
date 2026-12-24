-- 0005: Share capital and savings. Balances are always CALCULATED from the transaction
-- history (never stored separately), so they can never drift out of step.

CREATE TABLE share_accounts (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id  UUID NOT NULL UNIQUE REFERENCES members(id),
  opened_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- "shares" = shares subscribed (+/-). "amount_paid" = money paid towards them (+/-).
-- This keeps subscribed shares and fully paid shares distinct, as the blueprint requires.
CREATE TABLE share_transactions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  share_account_id        UUID NOT NULL REFERENCES share_accounts(id),
  transaction_type        TEXT NOT NULL CHECK (transaction_type IN
                          ('subscription', 'payment', 'transfer_in', 'transfer_out', 'adjustment', 'reversal')),
  shares                  INTEGER NOT NULL DEFAULT 0,
  amount_paid             NUMERIC(18,2) NOT NULL DEFAULT 0,
  share_value_at_time     NUMERIC(18,2) NOT NULL CHECK (share_value_at_time > 0),  -- snapshot: later policy changes never alter history
  payment_notification_id UUID REFERENCES payment_notifications(id),
  journal_id              UUID REFERENCES journals(id),
  note                    TEXT,
  created_by              UUID NOT NULL REFERENCES users(id),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT share_tx_not_empty CHECK (shares <> 0 OR amount_paid <> 0)
);
CREATE INDEX share_transactions_account_idx ON share_transactions (share_account_id);
CREATE TRIGGER share_transactions_no_change BEFORE UPDATE OR DELETE ON share_transactions FOR EACH ROW EXECUTE FUNCTION prevent_mutation();

CREATE TABLE savings_products (
  id             SMALLSERIAL PRIMARY KEY,
  code           TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  frequency      TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  minimum_amount NUMERIC(18,2) NOT NULL CHECK (minimum_amount >= 0),
  interest_rate  NUMERIC(7,4) CHECK (interest_rate >= 0),     -- NULL = no interest; set by Super Admin
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER savings_products_updated_at BEFORE UPDATE ON savings_products FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE savings_accounts (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id          UUID NOT NULL REFERENCES members(id),
  savings_product_id SMALLINT NOT NULL REFERENCES savings_products(id),
  target_amount      NUMERIC(18,2) CHECK (target_amount > 0),
  status             TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  opened_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (member_id, savings_product_id)
);

-- amount is SIGNED: deposits positive, withdrawals negative.
CREATE TABLE savings_transactions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  savings_account_id      UUID NOT NULL REFERENCES savings_accounts(id),
  transaction_type        TEXT NOT NULL CHECK (transaction_type IN ('deposit', 'withdrawal', 'adjustment', 'reversal')),
  amount                  NUMERIC(18,2) NOT NULL CHECK (amount <> 0),
  payment_notification_id UUID REFERENCES payment_notifications(id),
  journal_id              UUID REFERENCES journals(id),
  note                    TEXT,
  created_by              UUID NOT NULL REFERENCES users(id),
  approved_by             UUID REFERENCES users(id),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT savings_deposit_positive CHECK (transaction_type <> 'deposit' OR amount > 0),
  CONSTRAINT savings_withdrawal_negative CHECK (transaction_type <> 'withdrawal' OR amount < 0)
);
CREATE INDEX savings_transactions_account_idx ON savings_transactions (savings_account_id);
CREATE TRIGGER savings_transactions_no_change BEFORE UPDATE OR DELETE ON savings_transactions FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
