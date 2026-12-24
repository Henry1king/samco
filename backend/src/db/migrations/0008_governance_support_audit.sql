-- 0008: Announcements, governance, dividends, support tickets, audit trail, system settings

CREATE SEQUENCE support_ticket_number_seq START 1;

CREATE TABLE announcements (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  body         TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  expires_at   TIMESTAMPTZ,
  created_by   UUID NOT NULL REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER announcements_updated_at BEFORE UPDATE ON announcements FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE meetings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT NOT NULL,
  meeting_type TEXT NOT NULL,                 -- e.g. 'agm', 'general', 'committee' (list not fixed by the blueprint)
  scheduled_at TIMESTAMPTZ NOT NULL,
  venue        TEXT,
  agenda       TEXT,
  minutes      TEXT,
  status       TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'held', 'cancelled')),
  created_by   UUID NOT NULL REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER meetings_updated_at BEFORE UPDATE ON meetings FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE attendance (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id  UUID NOT NULL REFERENCES meetings(id),
  member_id   UUID NOT NULL REFERENCES members(id),
  attended    BOOLEAN NOT NULL DEFAULT TRUE,
  recorded_by UUID NOT NULL REFERENCES users(id),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (meeting_id, member_id)
);

CREATE TABLE resolutions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id     UUID REFERENCES meetings(id),
  title          TEXT NOT NULL,
  resolution_text TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'passed', 'rejected')),
  decided_at     TIMESTAMPTZ,
  recorded_by    UUID NOT NULL REFERENCES users(id),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A dividend must point to the resolution that formally declared it. No fixed rate is ever assumed.
CREATE TABLE dividend_records (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  financial_year      TEXT NOT NULL,
  member_id           UUID NOT NULL REFERENCES members(id),
  resolution_id       UUID NOT NULL REFERENCES resolutions(id),
  calculation_method  TEXT NOT NULL,
  amount              NUMERIC(18,2) NOT NULL CHECK (amount >= 0),
  status              TEXT NOT NULL DEFAULT 'declared' CHECK (status IN ('declared', 'paid')),
  journal_id          UUID REFERENCES journals(id),
  created_by          UUID NOT NULL REFERENCES users(id),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (financial_year, member_id)
);

CREATE TABLE support_tickets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT NOT NULL UNIQUE
                DEFAULT ('TKT-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('support_ticket_number_seq')::text, 6, '0')),
  member_id     UUID REFERENCES members(id),          -- NULL for public (non-member) enquiries
  contact_name  TEXT NOT NULL,
  contact_email TEXT,
  contact_phone TEXT,
  ticket_type   TEXT NOT NULL CHECK (ticket_type IN ('enquiry', 'complaint', 'help_request')),
  subject       TEXT NOT NULL,
  message       TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  assigned_to   UUID REFERENCES users(id),
  resolved_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER support_tickets_updated_at BEFORE UPDATE ON support_tickets FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE audit_logs (
  id          BIGSERIAL PRIMARY KEY,
  user_id     UUID REFERENCES users(id),
  action      TEXT NOT NULL,                 -- e.g. 'payment.verified', 'member.approved'
  entity_type TEXT,
  entity_id   TEXT,
  details     JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address  TEXT,
  user_agent  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_user_idx ON audit_logs (user_id);
CREATE INDEX audit_logs_entity_idx ON audit_logs (entity_type, entity_id);
CREATE INDEX audit_logs_created_idx ON audit_logs (created_at);
CREATE TRIGGER audit_logs_no_change BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION prevent_mutation();
CREATE TRIGGER audit_logs_no_truncate BEFORE TRUNCATE ON audit_logs FOR EACH STATEMENT EXECUTE FUNCTION prevent_mutation();

CREATE TABLE system_settings (
  key         TEXT PRIMARY KEY,
  value       JSONB NOT NULL,
  description TEXT,
  status      TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'confirmed')),  -- 'confirmed' = checked against registered bye-laws
  updated_by  UUID REFERENCES users(id),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
