BEGIN;

CREATE TABLE notifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    booking_id BIGINT REFERENCES bookings(id),
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    notification_type VARCHAR(30) NOT NULL
        CHECK (notification_type IN (
            'booking_approved',
            'booking_rejected',
            'booking_reminder',
            'booking_cancelled',
            'maintenance',
            'no_show',
            'system'
        )),
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE booking_rules (
    id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    max_booking_minutes INTEGER NOT NULL DEFAULT 180
        CHECK (max_booking_minutes > 0),
    advance_booking_days INTEGER NOT NULL DEFAULT 14
        CHECK (advance_booking_days > 0),
    no_show_grace_minutes INTEGER NOT NULL DEFAULT 15
        CHECK (no_show_grace_minutes >= 0),
    updated_by BIGINT REFERENCES users(id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id BIGINT,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX notifications_user_id_idx
ON notifications(user_id);

CREATE INDEX notifications_unread_idx
ON notifications(user_id)
WHERE read_at IS NULL;

CREATE INDEX audit_logs_user_id_idx
ON audit_logs(user_id);

INSERT INTO booking_rules (id)
VALUES (1);

GRANT SELECT ON notifications, booking_rules, audit_logs
TO labease_app;

COMMIT;