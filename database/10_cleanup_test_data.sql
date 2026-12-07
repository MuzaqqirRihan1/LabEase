BEGIN;

-- Remove temporary test bookings
DELETE FROM bookings
WHERE purpose IN (
    'Concurrent Test Booking A',
    'Concurrent Test Booking B',
    'Concurrent Maintenance Booking Test',
    'Concurrent Reverse Test Booking'
)
AND user_id IN (
    SELECT id FROM users
    WHERE email IN (
        'concurrent-a@example.invalid',
        'concurrent-b@example.invalid'
    )
);

-- Remove temporary maintenance records
DELETE FROM maintenance
WHERE resource_id = 11
AND reason IN (
    'Concurrent Maintenance Test',
    'Concurrent Reverse Maintenance Test'
);

-- Remove temporary test laboratory
DELETE FROM resources
WHERE id = 11
AND name = 'Temporary Concurrent Test Lab';

-- Remove temporary test accounts
DELETE FROM users
WHERE email IN (
    'concurrent-a@example.invalid',
    'concurrent-b@example.invalid',
    'concurrent-admin@example.invalid'
)
AND is_active = FALSE;

COMMIT;