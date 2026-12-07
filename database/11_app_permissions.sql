BEGIN;

-- User registration and account management
GRANT INSERT, UPDATE ON users
TO labease_app;

-- Resource management
GRANT INSERT, UPDATE ON resources
TO labease_app;

-- Booking creation and status updates
GRANT INSERT, UPDATE ON bookings, booking_items
TO labease_app;

-- Maintenance scheduling
GRANT INSERT, UPDATE ON maintenance
TO labease_app;

-- QR check-in records
GRANT INSERT ON check_ins
TO labease_app;

-- Notifications
GRANT INSERT, UPDATE ON notifications
TO labease_app;

-- Booking policy management
GRANT UPDATE ON booking_rules
TO labease_app;

-- Audit logging
GRANT INSERT ON audit_logs
TO labease_app;

-- Access to existing sequences
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public
TO labease_app;

COMMIT;