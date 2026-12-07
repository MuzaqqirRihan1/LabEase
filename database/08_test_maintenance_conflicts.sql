BEGIN;

DO $$
DECLARE
    admin_id BIGINT;
    student_id BIGINT;
    lab_id BIGINT;
    test_booking_id BIGINT;
    start_time TIMESTAMPTZ := NOW() + INTERVAL '1 day';
BEGIN

    -- Create temporary test accounts
    INSERT INTO users
        (full_name, email, password_hash, role, is_active)
    VALUES
        ('Test Admin', 'maintenance-admin@example.invalid',
         'disabled-test-account', 'admin', FALSE)
    RETURNING id INTO admin_id;

    INSERT INTO users
        (full_name, email, password_hash, role, is_active)
    VALUES
        ('Test Student', 'maintenance-student@example.invalid',
         'disabled-test-account', 'student', FALSE)
    RETURNING id INTO student_id;

    -- Create a temporary lab
    INSERT INTO resources
        (name, resource_type, capacity)
    VALUES
        ('Temporary Test Lab', 'lab', 30)
    RETURNING id INTO lab_id;

    -- TEST A: Schedule maintenance
    INSERT INTO maintenance
        (resource_id, reason, starts_at, ends_at, created_by)
    VALUES
        (lab_id, 'Test maintenance',
         start_time + INTERVAL '1 hour',
         start_time + INTERVAL '3 hours',
         admin_id);

    RAISE NOTICE 'TEST A PASSED: Maintenance scheduled';

    -- TEST B: Booking overlaps maintenance
    BEGIN
        INSERT INTO bookings
            (user_id, purpose, starts_at, ends_at)
        VALUES
            (student_id, 'Conflicting booking',
             start_time,
             start_time + INTERVAL '2 hours')
        RETURNING id INTO test_booking_id;

        INSERT INTO booking_items
            (booking_id, resource_id, starts_at, ends_at, status)
        VALUES
            (test_booking_id, lab_id,
             start_time,
             start_time + INTERVAL '2 hours',
             'pending');

        RAISE EXCEPTION 'TEST B FAILED: Conflict accepted';

    EXCEPTION
        WHEN exclusion_violation THEN
            RAISE NOTICE 'TEST B PASSED: Booking blocked';
    END;

    -- TEST C: Booking after maintenance
    INSERT INTO bookings
        (user_id, purpose, starts_at, ends_at)
    VALUES
        (student_id, 'Valid booking',
         start_time + INTERVAL '3 hours',
         start_time + INTERVAL '5 hours')
    RETURNING id INTO test_booking_id;

    INSERT INTO booking_items
        (booking_id, resource_id, starts_at, ends_at, status)
    VALUES
        (test_booking_id, lab_id,
         start_time + INTERVAL '3 hours',
         start_time + INTERVAL '5 hours',
         'pending');

    RAISE NOTICE 'TEST C PASSED: Valid booking accepted';

    -- TEST D: Maintenance overlaps existing booking
    BEGIN
        INSERT INTO maintenance
            (resource_id, reason, starts_at, ends_at, created_by)
        VALUES
            (lab_id, 'Conflicting maintenance',
             start_time + INTERVAL '4 hours',
             start_time + INTERVAL '5 hours',
             admin_id);

        RAISE EXCEPTION 'TEST D FAILED: Conflict accepted';

    EXCEPTION
        WHEN exclusion_violation THEN
            RAISE NOTICE 'TEST D PASSED: Maintenance blocked';
    END;

END $$;

ROLLBACK;