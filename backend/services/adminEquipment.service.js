const pool = require("../db");

const { BookingError } = require("./booking.service");

// ================= DEFAULT AVAILABILITY WINDOW =================

function defaultWindow() {
  const now = Date.now();

  return {
    starts_at: new Date(now).toISOString(),

    ends_at: new Date(now + 60 * 60 * 1000).toISOString(),
  };
}

// ================= GET EQUIPMENT =================

async function getEquipment(
  equipmentId = null,
  window = defaultWindow(),
  db = pool,
) {
  const result = await db.query(
    `
      SELECT
        r.id,
        r.name,
        r.resource_type,
        r.description,
        r.location,
        r.is_active,
        r.created_at,

        EXISTS (
          SELECT 1
          FROM maintenance m
          WHERE m.resource_id = r.id

            AND m.status IN (
              'scheduled',
              'in_progress'
            )

            AND m.starts_at < $3::timestamptz
            AND m.ends_at > $2::timestamptz

        ) AS under_maintenance,

        EXISTS (
          SELECT 1
          FROM booking_items bi
          WHERE bi.resource_id = r.id

            AND bi.status IN (
              'pending',
              'approved',
              'checked_in'
            )

            AND bi.starts_at < $3::timestamptz
            AND bi.ends_at > $2::timestamptz

        ) AS has_booking_conflict,

        (
          SELECT COUNT(
            DISTINCT bi.booking_id
          )::integer

          FROM booking_items bi

          WHERE bi.resource_id = r.id

            AND bi.status IN (
              'pending',
              'approved',
              'checked_in'
            )

            AND bi.starts_at > statement_timestamp()

        ) AS upcoming_bookings

      FROM resources r

      WHERE r.resource_type = 'equipment'

        AND (
          $1::bigint IS NULL
          OR r.id = $1::bigint
        )

      ORDER BY r.name ASC, r.id ASC
    `,
    [equipmentId, window.starts_at, window.ends_at],
  );

  return result.rows.map((equipment) => {
    const available =
      equipment.is_active &&
      !equipment.under_maintenance &&
      !equipment.has_booking_conflict;

    return {
      ...equipment,

      total_units: 1,

      available_units: available ? 1 : 0,

      available,

      status: !equipment.is_active
        ? "inactive"
        : equipment.under_maintenance
          ? "maintenance"
          : equipment.has_booking_conflict
            ? "booked"
            : "bookable",
    };
  });
}

// ================= GET SINGLE EQUIPMENT =================

async function getEquipmentById(
  equipmentId,
  window = defaultWindow(),
  db = pool,
) {
  const equipment = await getEquipment(equipmentId, window, db);

  if (equipment.length === 0) {
    throw new BookingError(404, "Equipment not found", "equipment_not_found");
  }

  return equipment[0];
}

// ================= TRANSACTION HELPER =================

async function withTransaction(operation) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await operation(client);

    await client.query("COMMIT");

    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Equipment rollback error:", rollbackError);
    }

    throw error;
  } finally {
    client.release();
  }
}

// ================= CREATE EQUIPMENT =================

async function createEquipment({ name, description, location }) {
  return withTransaction(async (client) => {
    const result = await client.query(
      `
        INSERT INTO resources (
          name,
          resource_type,
          description,
          location,
          capacity,
          is_active
        )

        VALUES (
          $1,
          'equipment',
          $2,
          $3,
          NULL,
          TRUE
        )

        RETURNING id
      `,
      [name, description, location],
    );

    return getEquipmentById(result.rows[0].id, defaultWindow(), client);
  });
}

// ================= EDIT EQUIPMENT =================

async function updateEquipment(equipmentId, changes) {
  return withTransaction(async (client) => {
    const result = await client.query(
      `
        UPDATE resources

        SET
          name = COALESCE($2, name),

          description = COALESCE(
            $3,
            description
          ),

          location = COALESCE(
            $4,
            location
          )

        WHERE id = $1::bigint

          AND resource_type = 'equipment'

        RETURNING id
      `,
      [
        equipmentId,
        changes.name ?? null,
        changes.description ?? null,
        changes.location ?? null,
      ],
    );

    if (result.rows.length === 0) {
      throw new BookingError(404, "Equipment not found", "equipment_not_found");
    }

    return getEquipmentById(equipmentId, defaultWindow(), client);
  });
}

// ================= ACTIVATE / DEACTIVATE EQUIPMENT =================

async function updateEquipmentStatus(equipmentId, isActive) {
  return withTransaction(async (client) => {
    // Lock the equipment resource.

    const result = await client.query(
      `
        SELECT
          id,
          name,
          is_active

        FROM resources

        WHERE id = $1::bigint
          AND resource_type = 'equipment'

        FOR UPDATE
      `,
      [equipmentId],
    );

    if (result.rows.length === 0) {
      throw new BookingError(404, "Equipment not found", "equipment_not_found");
    }

    const equipment = result.rows[0];

    // Return current information if unchanged.

    if (equipment.is_active === isActive) {
      return getEquipmentById(equipmentId, defaultWindow(), client);
    }

    // Protect existing reservations.

    if (!isActive) {
      const bookingResult = await client.query(
        `
          SELECT EXISTS (
            SELECT 1

            FROM booking_items bi

            WHERE bi.resource_id = $1::bigint

              AND bi.status IN (
                'pending',
                'approved',
                'checked_in'
              )

              AND (
                bi.ends_at > clock_timestamp()
                OR bi.status = 'checked_in'
              )

          ) AS has_active_bookings
        `,
        [equipmentId],
      );

      if (bookingResult.rows[0].has_active_bookings) {
        throw new BookingError(
          409,
          "Cannot deactivate equipment with active or upcoming reservations",
          "active_bookings_exist",
        );
      }
    }

    // Update equipment status.

    await client.query(
      `
        UPDATE resources

        SET is_active = $2

        WHERE id = $1::bigint
          AND resource_type = 'equipment'
      `,
      [equipmentId, isActive],
    );

    return getEquipmentById(equipmentId, defaultWindow(), client);
  });
}

// ================= EXPORT FUNCTIONS =================

module.exports = {
  defaultWindow,
  getEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  updateEquipmentStatus,
};
