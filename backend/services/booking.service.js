const pool = require("../db");

const { getResourceAvailability } = require("./resource.service");
const { notifyBookingCancelled } = require("./notification.service");

// ================= BOOKING ERROR =================

class BookingError extends Error {
  constructor(status, message, reason = null) {
    super(message);

    this.status = status;
    this.reason = reason;
    this.suggestions = [];
  }
}

// ================= GET BOOKING RULES =================

async function getBookingRules() {
  const result = await pool.query(`
    SELECT
      max_booking_minutes,
      advance_booking_days,
      no_show_grace_minutes
    FROM booking_rules
    WHERE id = 1
  `);

  if (result.rows.length === 0) {
    throw new BookingError(
      503,
      "Booking rules are not configured",
      "booking_rules_missing",
    );
  }

  const rules = result.rows[0];

  if (
    !Number.isInteger(rules.max_booking_minutes) ||
    rules.max_booking_minutes <= 0 ||
    !Number.isInteger(rules.advance_booking_days) ||
    rules.advance_booking_days < 0
  ) {
    throw new BookingError(
      503,
      "Booking rules are invalid",
      "booking_rules_invalid",
    );
  }

  return rules;
}

// ================= VALIDATE BOOKING RULES =================

async function validateBookingRules(startsAt, endsAt) {
  const rules = await getBookingRules();

  const start = new Date(startsAt);
  const end = new Date(endsAt);

  const now = Date.now();

  // Check maximum booking duration

  const durationMinutes = (end.getTime() - start.getTime()) / 60000;

  if (durationMinutes > rules.max_booking_minutes) {
    throw new BookingError(
      400,
      `Booking duration cannot exceed ${rules.max_booking_minutes} minutes`,
      "booking_duration_exceeded",
    );
  }

  // Check maximum advance booking period

  const latestAllowedStart =
    now + rules.advance_booking_days * 24 * 60 * 60 * 1000;

  if (start.getTime() > latestAllowedStart) {
    throw new BookingError(
      400,
      `Bookings can only be made up to ${rules.advance_booking_days} days in advance`,
      "advance_booking_limit_exceeded",
    );
  }

  return rules;
}

// ================= NORMALIZE RESOURCE IDS =================

function normalizeResourceIds(resourceIds, resourceId) {
  const supplied =
    resourceIds !== undefined
      ? resourceIds
      : resourceId !== undefined && resourceId !== null
        ? [resourceId]
        : [];

  if (!Array.isArray(supplied) || supplied.length === 0) {
    throw new BookingError(
      400,
      "At least one resource ID is required",
      "invalid_resource_ids",
    );
  }

  const ids = supplied.map((value) => {
    if (typeof value !== "string" && typeof value !== "number") {
      throw new BookingError(400, "Invalid resource ID", "invalid_resource_id");
    }

    if (typeof value === "number" && !Number.isSafeInteger(value)) {
      throw new BookingError(400, "Invalid resource ID", "invalid_resource_id");
    }

    const id = String(value);

    if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) {
      throw new BookingError(400, "Invalid resource ID", "invalid_resource_id");
    }

    return id;
  });

  if (new Set(ids).size !== ids.length) {
    throw new BookingError(
      400,
      "Duplicate resources are not allowed",
      "duplicate_resource",
    );
  }

  // Consistent locking order prevents deadlocks.
  return ids.sort((a, b) => {
    const left = BigInt(a);
    const right = BigInt(b);

    return left < right ? -1 : left > right ? 1 : 0;
  });
}

// Find the next three half-hour-aligned slots where every requested resource
// is available. Suggestions are informational; the normal booking flow still
// performs the authoritative transactional conflict check.
async function findNearestAvailableSlots(
  resourceIds,
  startsAt,
  endsAt,
  db = pool,
) {
  const duration = new Date(endsAt).getTime() - new Date(startsAt).getTime();
  const requestedStart = new Date(startsAt).getTime();
  const step = 30 * 60 * 1000;
  let candidate = Math.ceil((requestedStart + 1) / step) * step;
  const suggestions = [];
  const limit = Math.min(7 * 24 * 2, 336);

  for (
    let index = 0;
    index < limit && suggestions.length < 3;
    index += 1, candidate += step
  ) {
    const candidateEnd = candidate + duration;
    let available = true;
    for (const resourceId of resourceIds) {
      const result = await getResourceAvailability(
        resourceId,
        new Date(candidate).toISOString(),
        new Date(candidateEnd).toISOString(),
        db,
      );
      if (!result || !result.available) {
        available = false;
        break;
      }
    }
    if (available) {
      suggestions.push({
        starts_at: new Date(candidate).toISOString(),
        ends_at: new Date(candidateEnd).toISOString(),
      });
    }
  }
  return suggestions;
}

// Find the next three half-hour-aligned slots where every requested resource
// is available. Suggestions are informational; the normal booking flow still
// performs the authoritative transactional conflict check.
async function findNearestAvailableSlots(
  resourceIds,
  startsAt,
  endsAt,
  db = pool,
) {
  const duration = new Date(endsAt).getTime() - new Date(startsAt).getTime();
  const requestedStart = new Date(startsAt).getTime();
  const step = 30 * 60 * 1000;
  let candidate = Math.ceil((requestedStart + 1) / step) * step;
  const suggestions = [];
  const limit = Math.min(7 * 24 * 2, 336);

  for (
    let index = 0;
    index < limit && suggestions.length < 3;
    index += 1, candidate += step
  ) {
    const candidateEnd = candidate + duration;
    let available = true;
    for (const resourceId of resourceIds) {
      const result = await getResourceAvailability(
        resourceId,
        new Date(candidate).toISOString(),
        new Date(candidateEnd).toISOString(),
        db,
      );
      if (!result || !result.available) {
        available = false;
        break;
      }
    }
    if (available) {
      suggestions.push({
        starts_at: new Date(candidate).toISOString(),
        ends_at: new Date(candidateEnd).toISOString(),
      });
    }
  }
  return suggestions;
}

// ================= CREATE BOOKING =================

async function createBooking({
  userId,
  resourceId,
  resourceIds,
  purpose,
  startsAt,
  endsAt,
}) {
  // Support both old single-resource requests
  // and new multiple-resource requests.

  const ids = normalizeResourceIds(resourceIds, resourceId);

  // Validate university booking rules.

  await validateBookingRules(startsAt, endsAt);

  const client = await pool.connect();

  try {
    // ================= START TRANSACTION =================

    await client.query("BEGIN");

    // ================= LOCK ALL RESOURCES =================

    const resourceResult = await client.query(
      `
        SELECT
          id,
          name,
          resource_type,
          is_active

        FROM resources

        WHERE id = ANY($1::bigint[])

        ORDER BY id

        FOR UPDATE
      `,
      [ids],
    );

    if (resourceResult.rows.length !== ids.length) {
      throw new BookingError(
        404,
        "One or more resources were not found",
        "resource_not_found",
      );
    }

    const resources = resourceResult.rows;

    // ================= CHECK RESOURCE AVAILABILITY =================

    for (const resource of resources) {
      const availability = await getResourceAvailability(
        resource.id,
        startsAt,
        endsAt,
        client,
      );

      if (!availability) {
        throw new BookingError(404, "Resource not found", "resource_not_found");
      }

      if (!availability.available) {
        const conflict = new BookingError(
          409,
          "Resource is not available for the selected time",
          availability.reason,
        );
        conflict.suggestions = await findNearestAvailableSlots(
          ids,
          startsAt,
          endsAt,
          client,
        );
        throw conflict;
      }
    }

    // ================= INSERT MAIN BOOKING =================

    const bookingResult = await client.query(
      `
        INSERT INTO bookings (
          user_id,
          purpose,
          starts_at,
          ends_at,
          status
        )
        VALUES (
          $1,
          $2,
          $3::timestamptz,
          $4::timestamptz,
          'pending'
        )
        RETURNING
          id,
          user_id,
          purpose,
          starts_at,
          ends_at,
          status
      `,
      [userId, purpose, startsAt, endsAt],
    );

    const booking = bookingResult.rows[0];

    // ================= INSERT BOOKING ITEMS =================

    const items = [];

    for (const resource of resources) {
      const itemResult = await client.query(
        `
          INSERT INTO booking_items (
            booking_id,
            resource_id,
            starts_at,
            ends_at,
            status
          )
          VALUES (
            $1,
            $2,
            $3::timestamptz,
            $4::timestamptz,
            'pending'
          )
          RETURNING
            id,
            booking_id,
            resource_id,
            starts_at,
            ends_at,
            status
        `,
        [booking.id, resource.id, startsAt, endsAt],
      );

      items.push({
        ...itemResult.rows[0],
        resource_name: resource.name,
        resource_type: resource.resource_type,
      });
    }

    // ================= COMMIT TRANSACTION =================

    await client.query("COMMIT");

    return {
      ...booking,
      items,
    };
  } catch (error) {
    // ================= ROLLBACK =================

    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Booking rollback error:", rollbackError);
    }

    // PostgreSQL exclusion constraint violation.

    if (error.code === "23P01") {
      throw new BookingError(
        409,
        "The selected resource has a scheduling conflict",
        "schedule_conflict",
      );
    }

    // Database trigger rejected the reservation.

    if (error.code === "P0001") {
      console.error("Booking trigger error:", error);

      throw new BookingError(
        409,
        "The database rejected the booking request",
        "booking_rejected",
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

// ================= UPDATE TEACHER BOOKING =================

async function updateTeacherBooking({
  userId,
  bookingId,
  resourceIds,
  purpose,
  startsAt,
  endsAt,
}) {
  const ids = normalizeResourceIds(resourceIds, undefined);
  await validateBookingRules(startsAt, endsAt);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SET CONSTRAINTS ALL DEFERRED");
    const existingResult = await client.query(
      `SELECT id, user_id, purpose, starts_at, ends_at, status
       FROM bookings WHERE id = $1::bigint AND user_id = $2::bigint FOR UPDATE`,
      [bookingId, userId],
    );
    const existing = existingResult.rows[0];
    if (!existing)
      throw new BookingError(404, "Booking not found", "booking_not_found");
    if (!["pending", "approved"].includes(existing.status)) {
      throw new BookingError(
        409,
        "Only pending or approved bookings can be edited",
        "invalid_booking_status",
      );
    }
    if (new Date(existing.starts_at).getTime() <= Date.now()) {
      throw new BookingError(
        409,
        "A booking cannot be edited after its start time",
        "booking_already_started",
      );
    }

    const resourcesResult = await client.query(
      `SELECT id, name, resource_type, is_active FROM resources
       WHERE id = ANY($1::bigint[]) ORDER BY id FOR UPDATE`,
      [ids],
    );
    if (resourcesResult.rows.length !== ids.length) {
      throw new BookingError(
        404,
        "One or more resources were not found",
        "resource_not_found",
      );
    }
    const inactive = resourcesResult.rows.find(
      (resource) => !resource.is_active,
    );
    if (inactive)
      throw new BookingError(
        409,
        `${inactive.name} is inactive`,
        "inactive_resource",
      );

    for (const resource of resourcesResult.rows) {
      const availability = await getResourceAvailability(
        resource.id,
        startsAt,
        endsAt,
        client,
        bookingId,
      );
      if (!availability || !availability.available) {
        throw new BookingError(
          409,
          `${resource.name} is not available for the selected time`,
          availability?.reason || "resource_not_available",
        );
      }
    }

    await client.query(
      `UPDATE bookings
       SET purpose = $2, starts_at = $3::timestamptz, ends_at = $4::timestamptz,
           qr_token_hash = NULL, qr_token_expires_at = NULL
       WHERE id = $1::bigint`,
      [bookingId, purpose, startsAt, endsAt],
    );

    await client.query(
      `DELETE FROM booking_items
       WHERE booking_id = $1::bigint AND NOT (resource_id = ANY($2::bigint[]))`,
      [bookingId, ids],
    );

    for (const resource of resourcesResult.rows) {
      await client.query(
        `INSERT INTO booking_items (booking_id, resource_id, starts_at, ends_at, status)
         VALUES ($1::bigint, $2::bigint, $3::timestamptz, $4::timestamptz, $5)
         ON CONFLICT (booking_id, resource_id) DO NOTHING`,
        [bookingId, resource.id, startsAt, endsAt, existing.status],
      );
    }

    await client.query("COMMIT");
    const updated = await getMyBookings(userId, bookingId);
    return updated[0];
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error.code === "23P01" || error.code === "P0001") {
      throw new BookingError(
        409,
        "The edited booking conflicts with another reservation or maintenance schedule",
        "schedule_conflict",
      );
    }
    if (error.code === "40001" || error.code === "40P01") {
      throw new BookingError(
        409,
        "The booking changed during this update. Refresh and try again.",
        "concurrent_update",
      );
    }
    throw error;
  } finally {
    client.release();
  }
}

// ================= RETRIEVE PERSONAL BOOKINGS =================

async function getMyBookings(userId, bookingId = null) {
  const values = [userId];

  let query = `
    SELECT
      b.id,
      b.user_id,
      b.purpose,
      b.starts_at,
      b.ends_at,
      b.status,

      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'id', bi.id::text,
              'resource_id', r.id::text,
              'resource_name', r.name,
              'resource_type', r.resource_type,
              'location', r.location,
              'starts_at', bi.starts_at,
              'ends_at', bi.ends_at,
              'status', bi.status
            )
            ORDER BY bi.id
          )
          FROM booking_items bi
          JOIN resources r
            ON r.id = bi.resource_id
          WHERE bi.booking_id = b.id
        ),
        '[]'::json
      ) AS items

    FROM bookings b
    WHERE b.user_id = $1::bigint
  `;

  if (bookingId !== null) {
    values.push(bookingId);

    query += " AND b.id = $2::bigint";
  }

  query += " ORDER BY b.starts_at DESC, b.id DESC";

  const result = await pool.query(query, values);

  return result.rows;
}

// ================= CANCEL BOOKING =================

async function cancelBooking(userId, bookingId) {
  const client = await pool.connect();

  try {
    // Start transaction

    await client.query("BEGIN");

    await client.query("SET CONSTRAINTS ALL DEFERRED");

    // Find the booking and lock its record

    const result = await client.query(
      `
        SELECT
          id,
          user_id,
          starts_at,
          ends_at,
          status
        FROM bookings
        WHERE id = $1::bigint
          AND user_id = $2::bigint
        FOR UPDATE
      `,
      [bookingId, userId],
    );

    // Booking does not exist or belongs
    // to another student

    if (result.rows.length === 0) {
      throw new BookingError(404, "Booking not found");
    }

    const booking = result.rows[0];

    // Check whether the status allows cancellation

    const cancellableStatuses = ["pending", "approved"];

    if (!cancellableStatuses.includes(booking.status)) {
      throw new BookingError(
        409,
        "This booking cannot be cancelled",
        "invalid_booking_status",
      );
    }

    // Cancel only before the booking starts

    const updatedResult = await client.query(
      `
        UPDATE bookings
        SET status = 'cancelled'
        WHERE id = $1::bigint
          AND user_id = $2::bigint
          AND status IN ('pending', 'approved')
          AND starts_at > clock_timestamp()
        RETURNING
          id,
          user_id,
          purpose,
          starts_at,
          ends_at,
          status
      `,
      [bookingId, userId],
    );

    if (updatedResult.rows.length === 0) {
      throw new BookingError(
        409,
        "Bookings cannot be cancelled after their start time",
        "booking_already_started",
      );
    }

    // Synchronize the associated booking items

    await client.query(
      `
        UPDATE booking_items
        SET status = 'cancelled'
        WHERE booking_id = $1::bigint
          AND status IS DISTINCT FROM 'cancelled'
      `,
      [bookingId],
    );

    // Save both updates permanently

    await client.query("COMMIT");

    try {
      await notifyBookingCancelled(updatedResult.rows[0]);
    } catch (notificationError) {
      console.error(
        "Booking cancellation notification failed:",
        notificationError.message,
      );
    }

    return updatedResult.rows[0];
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Cancellation rollback error:", rollbackError);
    }

    throw error;
  } finally {
    client.release();
  }
}

// ================= EXPORT FUNCTIONS =================

module.exports = {
  createBooking,
  getBookingRules,
  getMyBookings,
  cancelBooking,
  updateTeacherBooking,
  BookingError,
};
