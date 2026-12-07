BEGIN;

INSERT INTO resources
    (name, resource_type, description, location, capacity)
VALUES
    (
        'Computer Lab 01',
        'lab',
        'Computer lab for programming and software development',
        'CSE Department',
        40
    ),
    (
        'Computer Lab 02',
        'lab',
        'Computer lab for practical classes',
        'CSE Department',
        35
    ),
    (
        'Networking Lab',
        'lab',
        'Lab for computer networking experiments',
        'CSE Department',
        30
    ),
    (
        'Electronics Lab',
        'lab',
        'Lab for electronics experiments',
        'Engineering Department',
        25
    ),
    (
        'Projector 01',
        'equipment',
        'Multimedia projector',
        'Equipment Room',
        NULL
    ),
    (
        'Projector 02',
        'equipment',
        'Multimedia projector',
        'Equipment Room',
        NULL
    ),
    (
        'Oscilloscope 01',
        'equipment',
        'Digital oscilloscope',
        'Electronics Lab',
        NULL
    ),
    (
        'Arduino Kit 01',
        'equipment',
        'Microcontroller development kit',
        'Equipment Room',
        NULL
    );

COMMIT;