ALTER TABLE single_performance_drafts
    ADD COLUMN IF NOT EXISTS venue TEXT,
    ADD COLUMN IF NOT EXISTS runtime_minutes INTEGER CHECK (runtime_minutes IS NULL OR runtime_minutes > 0),
    ADD COLUMN IF NOT EXISTS inquiry_contact TEXT,
    ADD COLUMN IF NOT EXISTS ticket_price INTEGER CHECK (ticket_price IS NULL OR ticket_price >= 0),
    ADD COLUMN IF NOT EXISTS max_tickets_per_person INTEGER CHECK (max_tickets_per_person IS NULL OR max_tickets_per_person > 0),
    ADD COLUMN IF NOT EXISTS bank_name TEXT,
    ADD COLUMN IF NOT EXISTS account_number TEXT,
    ADD COLUMN IF NOT EXISTS account_holder TEXT,
    ADD COLUMN IF NOT EXISTS deposit_deadline_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS reservation_close_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS cancellation_policy TEXT,
    ADD COLUMN IF NOT EXISTS privacy_retention_period TEXT,
    ADD COLUMN IF NOT EXISTS synopsis TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS project_note TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE single_performance_draft_sessions
    ADD COLUMN IF NOT EXISTS capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'OPEN'
      CHECK (status IN ('OPEN', 'CLOSED', 'CANCELLED'));
