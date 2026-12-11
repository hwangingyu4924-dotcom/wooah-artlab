ALTER TABLE single_performance_settings
    ADD COLUMN IF NOT EXISTS synopsis TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS project_note TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS privacy_retention_period TEXT,
    ADD COLUMN IF NOT EXISTS reservation_close_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS single_performance_drafts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL,
    organization_name TEXT NOT NULL,
    project_name TEXT NOT NULL,
    performance_date DATE NOT NULL,
    payment_method TEXT NOT NULL,
    reservation_policy TEXT NOT NULL,
    reservation_open BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS single_performance_draft_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    draft_id UUID NOT NULL REFERENCES single_performance_drafts(id) ON DELETE CASCADE,
    session_number INTEGER NOT NULL CHECK (session_number > 0),
    label TEXT NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    UNIQUE (draft_id, session_number)
);

DROP TRIGGER IF EXISTS update_single_performance_drafts_modtime ON single_performance_drafts;
CREATE TRIGGER update_single_performance_drafts_modtime
    BEFORE UPDATE ON single_performance_drafts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
