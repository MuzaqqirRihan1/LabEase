BEGIN;

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE bookings (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    purpose TEXT NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'approved',
            'rejected',
            'cancelled',
            'checked_in',
            'completed',
            'no_show'
        )),
    approved_by BIGINT REFERENCES users(id),
    approved_at TIMESTAMPTZ,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (ends_at > starts_at),
    UNIQUE (id, starts_at, ends_at, status)
);

CREATE TABLE booking_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id BIGINT NOT NULL,
    resource_id BIGINT NOT NULL REFERENCES resources(id),
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL,

    FOREIGN KEY (booking_id, starts_at, ends_at, status)
        REFERENCES bookings(id, starts_at, ends_at, status)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    UNIQUE (booking_id, resource_id),
    CHECK (ends_at > starts_at),

    EXCLUDE USING gist (
        resource_id WITH =,
        tstzrange(starts_at, ends_at, '[)') WITH &&
    )
    WHERE (status IN (
        'pending', 'approved', 'checked_in'
    ))
);

CREATE INDEX bookings_user_id_idx
ON bookings(user_id);

CREATE INDEX booking_items_resource_id_idx
ON booking_items(resource_id);

GRANT SELECT ON bookings, booking_items TO labease_app;

COMMIT;