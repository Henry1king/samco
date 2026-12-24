-- 0006: Solar catalogue, orders and member contribution accounts

CREATE SEQUENCE solar_order_number_seq START 1;

CREATE TABLE solar_products (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name               TEXT NOT NULL,
  category           TEXT NOT NULL CHECK (category IN
                     ('solar_panel', 'inverter', 'lithium_battery', 'charge_controller', 'complete_package', 'service')),
  brand              TEXT,
  supplier_name      TEXT,
  description        TEXT,
  price              NUMERIC(18,2) NOT NULL CHECK (price >= 0),
  quantity_available INTEGER NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
  image_storage_key  TEXT,
  is_active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER solar_products_updated_at BEFORE UPDATE ON solar_products FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE solar_orders (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number     TEXT NOT NULL UNIQUE
                   DEFAULT ('SOL-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('solar_order_number_seq')::text, 6, '0')),
  member_id        UUID NOT NULL REFERENCES members(id),
  solar_product_id UUID NOT NULL REFERENCES solar_products(id),
  quantity         INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price_at_order NUMERIC(18,2) NOT NULL CHECK (unit_price_at_order >= 0),   -- price snapshot
  total_price      NUMERIC(18,2) NOT NULL CHECK (total_price >= 0),
  purchase_mode    TEXT NOT NULL DEFAULT 'full_funding' CHECK (purchase_mode IN ('full_funding', 'financing')),
  status           TEXT NOT NULL DEFAULT 'funding' CHECK (status IN
                   ('funding', 'funded', 'equipment_requested', 'approved', 'allocated',
                    'delivered', 'installed', 'closed', 'rejected', 'cancelled')),
  decision_note    TEXT,
  approved_by      UUID REFERENCES users(id),
  approved_at      TIMESTAMPTZ,
  delivered_at     TIMESTAMPTZ,
  installed_at     TIMESTAMPTZ,
  closed_at        TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX solar_orders_member_idx ON solar_orders (member_id);
CREATE INDEX solar_orders_status_idx ON solar_orders (status);
CREATE TRIGGER solar_orders_updated_at BEFORE UPDATE ON solar_orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE solar_contribution_accounts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id        UUID NOT NULL REFERENCES members(id),
  solar_product_id UUID REFERENCES solar_products(id),
  solar_order_id   UUID UNIQUE REFERENCES solar_orders(id),
  goal_name        TEXT,
  target_amount    NUMERIC(18,2) NOT NULL CHECK (target_amount > 0),
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'closed')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX solar_contribution_accounts_member_idx ON solar_contribution_accounts (member_id);

-- amount is SIGNED (contributions positive).
CREATE TABLE solar_transactions (
  id                           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  solar_contribution_account_id UUID NOT NULL REFERENCES solar_contribution_accounts(id),
  transaction_type             TEXT NOT NULL CHECK (transaction_type IN ('contribution', 'adjustment', 'reversal')),
  amount                       NUMERIC(18,2) NOT NULL CHECK (amount <> 0),
  payment_notification_id      UUID REFERENCES payment_notifications(id),
  journal_id                   UUID REFERENCES journals(id),
  note                         TEXT,
  created_by                   UUID NOT NULL REFERENCES users(id),
  created_at                   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT solar_contribution_positive CHECK (transaction_type <> 'contribution' OR amount > 0)
);
CREATE INDEX solar_transactions_account_idx ON solar_transactions (solar_contribution_account_id);
CREATE TRIGGER solar_transactions_no_change BEFORE UPDATE OR DELETE ON solar_transactions FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
