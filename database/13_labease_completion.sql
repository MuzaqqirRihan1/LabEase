BEGIN;

-- Secure, one-time QR credential. Only the hash is persisted.
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS qr_token_hash CHAR(64),
  ADD COLUMN IF NOT EXISTS qr_token_expires_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS bookings_qr_expiry_idx
  ON bookings (qr_token_expires_at)
  WHERE qr_token_hash IS NOT NULL;

-- Prevent duplicate automated reminder/no-show notifications when the
-- scheduler runs more than once or the server restarts.
CREATE UNIQUE INDEX IF NOT EXISTS notifications_booking_reminder_once_idx
  ON notifications (user_id, booking_id)
  WHERE notification_type = 'booking_reminder' AND booking_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS notifications_no_show_once_idx
  ON notifications (user_id, booking_id)
  WHERE notification_type = 'no_show' AND booking_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS bookings_status_start_idx
  ON bookings (status, starts_at);

CREATE INDEX IF NOT EXISTS booking_items_resource_start_idx
  ON booking_items (resource_id, starts_at, ends_at);

COMMIT;
