-- Single-performance booking extension.
-- This migration is intentionally separate from the legacy OCC schema and is
-- not included in the existing vercel-build migration chain.

CREATE TABLE IF NOT EXISTS single_performance_settings (
    event_id UUID PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
    bank_name TEXT,
    account_number TEXT,
    account_holder TEXT,
    ticket_price INTEGER CHECK (ticket_price IS NULL OR ticket_price >= 0),
    max_tickets_per_person INTEGER CHECK (max_tickets_per_person IS NULL OR max_tickets_per_person > 0),
    reservation_open BOOLEAN NOT NULL DEFAULT FALSE,
    reservation_close_at TIMESTAMPTZ,
    deposit_deadline_at TIMESTAMPTZ,
    cancellation_policy TEXT,
    venue TEXT,
    runtime_minutes INTEGER CHECK (runtime_minutes IS NULL OR runtime_minutes > 0),
    inquiry_contact TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS performance_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    session_number INTEGER NOT NULL CHECK (session_number > 0),
    label TEXT NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    cancel_deadline_at TIMESTAMPTZ,
    capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED', 'CANCELLED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, session_number)
);

ALTER TABLE reservations
    ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES performance_sessions(id) ON DELETE RESTRICT;
ALTER TABLE reservations
    ADD COLUMN IF NOT EXISTS submission_key UUID;
CREATE UNIQUE INDEX IF NOT EXISTS idx_reservations_submission_key
    ON reservations(submission_key) WHERE submission_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_performance_sessions_event
    ON performance_sessions(event_id, session_number);
CREATE INDEX IF NOT EXISTS idx_reservations_session_status
    ON reservations(session_id, status);

DROP TRIGGER IF EXISTS update_single_performance_settings_modtime ON single_performance_settings;
CREATE TRIGGER update_single_performance_settings_modtime
    BEFORE UPDATE ON single_performance_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_performance_sessions_modtime ON performance_sessions;
CREATE TRIGGER update_performance_sessions_modtime
    BEFORE UPDATE ON performance_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
