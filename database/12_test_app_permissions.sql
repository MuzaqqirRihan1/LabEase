BEGIN;

DO $$
DECLARE
    v_user_id BIGINT;
    v_resource_id BIGINT;
    v_booking_id BIGINT;
    v_conflict_id BIGINT;
    t TIMESTAMPTZ := NOW() + INTERVAL '1 day';
BEGIN

    -- Verify application account
    IF current_user <> 'labease_app' THEN
        RAISE EXCEPTION 'Wrong database user';
    END IF;

    -- TEST A: Read resources
    PERFORM id FROM resources;

    RAISE NOTICE 'TEST A PASSED: Resources readable';

    -- TEST B: Create a temporary user
    INSERT INTO users
        (full_name, email, password_hash, role, is_active)
    VALUES
        ('Permission Test User',
         'permission-test@example.invalid',
         'disabled-test-account', 'student', FALSE)
    RETURNING id INTO v_user_id;

    RAISE NOTICE 'TEST B PASSED: User created';

    -- Create temporary resource
    INSERT INTO resources
        (name, resource_type, capacity)
    VALUES
        ('Temporary Permission Test Lab', 'lab', 30)
    RETURNING id INTO v_resource_id;

    -- TEST C: Create a booking
    INSERT INTO bookings
        (user_id, purpose, starts_at, ends_at)
    VALUES
        (v_user_id, 'Permission Test Booking',
         t, t + INTERVAL '2 hours')
    RETURNING id INTO v_booking_id;

    INSERT INTO booking_items
        (booking_id, resource_id, starts_at, ends_at, status)
    VALUES
        (v_booking_id, v_resource_id,
         t, t + INTERVAL '2 hours', 'pending');

    RAISE NOTICE 'TEST C PASSED: Booking created';

    -- TEST D: Prevent overlapping booking
    BEGIN
        INSERT INTO bookings
            (user_id, purpose, starts_at, ends_at)
        VALUES
            (v_user_id, 'Conflicting Test Booking',
             t, t + INTERVAL '2 hours')
        RETURNING id INTO v_conflict_id;

        INSERT INTO booking_items
            (booking_id, resource_id, starts_at, ends_at, status)
        VALUES
            (v_conflict_id, v_resource_id,
             t, t + INTERVAL '2 hours', 'pending');

        RAISE EXCEPTION 'TEST D FAILED';

    EXCEPTION
        WHEN exclusion_violation THEN
            RAISE NOTICE 'TEST D PASSED: Conflict prevented';
    END;

    -- TEST E: Update booking status
    UPDATE bookings
    SET status = 'cancelled'
    WHERE id = v_booking_id;

    RAISE NOTICE 'TEST E PASSED: Booking updated';

    -- TEST F: Verify restricted DELETE permission
    BEGIN
        DELETE FROM users
        WHERE id = v_user_id;

        RAISE EXCEPTION 'TEST F FAILED';

    EXCEPTION
        WHEN insufficient_privilege THEN
            RAISE NOTICE 'TEST F PASSED: DELETE denied';
    END;

END $$;

ROLLBACK;