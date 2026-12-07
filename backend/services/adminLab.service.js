const pool = require("../db");

const { BookingError } = require("./booking.service");

// ================= GET LABORATORIES =================

async function getLabs(labId = null, db = pool) {
  const result = await db.query(
    `
      SELECT
        r.id,
        r.name,
        r.resource_type,
        r.description,
        r.location,
        r.capacity,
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
            AND m.starts_at <= statement_timestamp()
            AND m.ends_at > statement_timestamp()
        ) AS under_maintenance,

        (
          SELECT COUNT(DISTINCT bi.booking_id)::integer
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

      WHERE r.resource_type = 'lab'

        AND (
          $1::bigint IS NULL
          OR r.id = $1::bigint
        )

      ORDER BY r.name ASC, r.id ASC
    `,
    [labId],
  );

  return result.rows.map((lab) => ({
    ...lab,

    status: !lab.is_active
      ? "inactive"
      : lab.under_maintenance
        ? "maintenance"
        : "bookable",
  }));
}

// ================= GET SINGLE LAB =================

async function getLabById(labId, db = pool) {
  const labs = await getLabs(labId, db);

  if (labs.length === 0) {
    throw new BookingError(404, "Laboratory not found", "lab_not_found");
  }

  return labs[0];
}

// ================= DATABASE TRANSACTION =================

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
      console.error("Lab operation rollback error:", rollbackError);
    }

    throw error;
  } finally {
    client.release();
  }
}

// ================= CREATE LABORATORY =================

async function createLab({ name, description, location, capacity }) {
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
          'lab',
          $2,
          $3,
          $4,
          TRUE
        )
        RETURNING id
      `,
      [name, description, location, capacity],
    );

    return getLabById(result.rows[0].id, client);
  });
}

// ================= EDIT LABORATORY =================

async function updateLab(labId, changes) {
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
          ),

          capacity = COALESCE(
            $5,
            capacity
          )

        WHERE id = $1::bigint
          AND resource_type = 'lab'

        RETURNING id
      `,
      [
        labId,
        changes.name ?? null,
        changes.description ?? null,
        changes.location ?? null,
        changes.capacity ?? null,
      ],
    );

    if (result.rows.length === 0) {
      throw new BookingError(404, "Laboratory not found", "lab_not_found");
    }

    return getLabById(labId, client);
  });
}

// ================= ACTIVATE / DEACTIVATE LAB =================

async function updateLabStatus(labId, isActive) {
  return withTransaction(async (client) => {
    // Lock the laboratory during the status change.

    const result = await client.query(
      `
        SELECT
          id,
          name,
          is_active

        FROM resources

        WHERE id = $1::bigint
          AND resource_type = 'lab'

        FOR UPDATE
      `,
      [labId],
    );

    if (result.rows.length === 0) {
      throw new BookingError(404, "Laboratory not found", "lab_not_found");
    }

    const lab = result.rows[0];

    // No change is necessary.

    if (lab.is_active === isActive) {
      return getLabById(labId, client);
    }

    // Prevent unsafe deactivation.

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
        [labId],
      );

      if (bookingResult.rows[0].has_active_bookings) {
        throw new BookingError(
          409,
          "Cannot deactivate a laboratory with active or upcoming reservations",
          "active_bookings_exist",
        );
      }
    }

    // Update laboratory status.

    await client.query(
      `
        UPDATE resources

        SET is_active = $2

        WHERE id = $1::bigint
          AND resource_type = 'lab'
      `,
      [labId, isActive],
    );

    return getLabById(labId, client);
  });
}

// ================= EXPORT FUNCTIONS =================

module.exports = {
  getLabs,
  getLabById,
  createLab,
  updateLab,
  updateLabStatus,
};
