-- Preserve every reservation cancellation and restoration without overwriting
-- the reservation row or its previous lifecycle state.
CREATE TABLE IF NOT EXISTS reservation_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    from_status TEXT NOT NULL,
    to_status TEXT NOT NULL,
    actor TEXT NOT NULL CHECK (actor IN ('AUDIENCE', 'ORGANIZER', 'SYSTEM')),
    organizer_id UUID REFERENCES organizers(id) ON DELETE SET NULL,
    reason TEXT,
    payment_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    total_price INTEGER NOT NULL CHECK (total_price >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reservation_status_history_reservation
    ON reservation_status_history(reservation_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reservation_status_history_event
    ON reservation_status_history(event_id, created_at DESC);
