BEGIN;

DO $$
DECLARE
    test_user BIGINT;
    lab_id BIGINT;
    booking_id BIGINT;
    maintenance_id BIGINT;
    t TIMESTAMPTZ := NOW() + INTERVAL '1 day';
BEGIN

    INSERT INTO users
        (full_name, email, password_hash, role, is_active)
    VALUES
        ('Update Test User', 'update-test@example.invalid',
         'disabled-test-account', 'student', FALSE)
    RETURNING id INTO test_user;

    INSERT INTO resources
        (name, resource_type, capacity)
    VALUES
        ('Temporary Update Test Lab', 'lab', 30)
    RETURNING id INTO lab_id;

    INSERT INTO maintenance
        (resource_id, reason, starts_at, ends_at, created_by)
    VALUES
        (lab_id, 'Test maintenance',
         t, t + INTERVAL '2 hours', test_user)
    RETURNING id INTO maintenance_id;

    INSERT INTO bookings
        (user_id, purpose, starts_at, ends_at)
    VALUES
        (test_user, 'Update test booking',
         t + INTERVAL '2 hours',
         t + INTERVAL '4 hours')
    RETURNING id INTO booking_id;

    INSERT INTO booking_items
        (booking_id, resource_id, starts_at, ends_at, status)
    VALUES
        (booking_id, lab_id,
         t + INTERVAL '2 hours',
         t + INTERVAL '4 hours', 'pending');

    -- TEST A: Conflicting booking update
    BEGIN
        UPDATE bookings
        SET starts_at = t + INTERVAL '1 hour'
        WHERE id = booking_id;

        RAISE EXCEPTION 'TEST A FAILED';

    EXCEPTION
        WHEN exclusion_violation THEN
            RAISE NOTICE 'TEST A PASSED: Booking update blocked';
    END;

    -- TEST B: Conflicting maintenance update
    BEGIN
        UPDATE maintenance
        SET ends_at = t + INTERVAL '3 hours'
        WHERE id = maintenance_id;

        RAISE EXCEPTION 'TEST B FAILED';

    EXCEPTION
        WHEN exclusion_violation THEN
            RAISE NOTICE 'TEST B PASSED: Maintenance update blocked';
    END;

    -- TEST C: Cancel the booking
    UPDATE bookings
    SET status = 'cancelled'
    WHERE id = booking_id;

    RAISE NOTICE 'TEST C PASSED: Booking cancelled';

    -- TEST D: Reuse the cancelled time slot
    UPDATE maintenance
    SET ends_at = t + INTERVAL '3 hours'
    WHERE id = maintenance_id;

    RAISE NOTICE 'TEST D PASSED: Cancelled slot reused';

    -- TEST E: Reactivate conflicting booking
    BEGIN
        UPDATE bookings
        SET status = 'pending'
        WHERE id = booking_id;

        RAISE EXCEPTION 'TEST E FAILED';

    EXCEPTION
        WHEN exclusion_violation THEN
            RAISE NOTICE 'TEST E PASSED: Reactivation blocked';
    END;

END $$;

ROLLBACK;