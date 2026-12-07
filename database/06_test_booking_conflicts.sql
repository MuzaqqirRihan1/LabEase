BEGIN;

DO $$
DECLARE
    student_id BIGINT;
    teacher_id BIGINT;
    lab_id BIGINT;
    booking_a BIGINT;
    booking_b BIGINT;
    booking_c BIGINT;
    start_time TIMESTAMPTZ := NOW() + INTERVAL '1 day';
BEGIN

    -- Create temporary test users
    INSERT INTO users
        (full_name, email, password_hash, role)
    VALUES
        ('Test Student', 'test-student@example.invalid',
         'disabled-test-account', 'student')
    RETURNING id INTO student_id;

    INSERT INTO users
        (full_name, email, password_hash, role)
    VALUES
        ('Test Teacher', 'test-teacher@example.invalid',
         'disabled-test-account', 'teacher')
    RETURNING id INTO teacher_id;

    -- Select Computer Lab 01
    SELECT id INTO STRICT lab_id
    FROM resources
    WHERE name = 'Computer Lab 01';

    -- Test A: Valid booking
    INSERT INTO bookings
        (user_id, purpose, starts_at, ends_at)
    VALUES
        (student_id, 'Test Booking A',
         start_time, start_time + INTERVAL '2 hours')
    RETURNING id INTO booking_a;

    INSERT INTO booking_items
        (booking_id, resource_id, starts_at, ends_at, status)
    VALUES
        (booking_a, lab_id, start_time,
         start_time + INTERVAL '2 hours', 'pending');

    RAISE NOTICE 'TEST A PASSED: Valid booking accepted';

    -- Test B: Overlapping booking
    BEGIN
        INSERT INTO bookings
            (user_id, purpose, starts_at, ends_at)
        VALUES
            (teacher_id, 'Test Booking B',
             start_time + INTERVAL '1 hour',
             start_time + INTERVAL '3 hours')
        RETURNING id INTO booking_b;

        INSERT INTO booking_items
            (booking_id, resource_id, starts_at, ends_at, status)
        VALUES
            (booking_b, lab_id,
             start_time + INTERVAL '1 hour',
             start_time + INTERVAL '3 hours', 'pending');

        RAISE EXCEPTION 'TEST B FAILED: Overlap accepted';

    EXCEPTION
        WHEN exclusion_violation THEN
            RAISE NOTICE 'TEST B PASSED: Overlap prevented';
    END;

    -- Test C: Non-overlapping booking
    INSERT INTO bookings
        (user_id, purpose, starts_at, ends_at)
    VALUES
        (teacher_id, 'Test Booking C',
         start_time + INTERVAL '2 hours',
         start_time + INTERVAL '4 hours')
    RETURNING id INTO booking_c;

    INSERT INTO booking_items
        (booking_id, resource_id, starts_at, ends_at, status)
    VALUES
        (booking_c, lab_id,
         start_time + INTERVAL '2 hours',
         start_time + INTERVAL '4 hours', 'pending');

    RAISE NOTICE 'TEST C PASSED: Adjacent booking accepted';

END $$;

ROLLBACK;