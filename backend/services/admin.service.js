const pool = require("../db");

const { BookingError } = require("./booking.service");
const { notifyBookingStatus } = require("./notification.service");

// ================= GET ALL BOOKINGS =================

async function getAdminBookings(bookingId = null, db = pool) {
  const values = [];

  let query = `
    SELECT
      b.id,
      b.user_id,
      b.purpose,
      b.starts_at,
      b.ends_at,
      b.status,
      ci.checked_in_at,
checked_in_user.full_name AS checked_in_by_name,

      json_build_object(
        'id', u.id::text,
        'full_name', u.full_name,
        'email', u.email,
        'university_id', u.university_id,
        'role', u.role
      ) AS student,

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

JOIN users u
    ON u.id = b.user_id

LEFT JOIN check_ins ci
    ON ci.booking_id = b.id

LEFT JOIN users checked_in_user
    ON checked_in_user.id = ci.checked_in_by

    WHERE TRUE
  `;

  // Retrieve a specific booking if an ID is provided.

  if (bookingId !== null) {
    values.push(bookingId);

    query += " AND b.id = $1::bigint";
  }

  // Pending bookings appear first.

  query += `
    ORDER BY
      CASE
        WHEN b.status = 'pending' THEN 0
        ELSE 1
      END,
      b.starts_at ASC,
      b.id DESC
  `;

  const result = await db.query(query, values);

  return result.rows;
}

// ================= UPDATE BOOKING STATUS =================

async function updateBookingStatus(bookingId, newStatus) {
  // Only approval and rejection are supported here.

  if (!["approved", "rejected"].includes(newStatus)) {
    throw new BookingError(400, "Invalid booking status", "invalid_status");
  }

  const client = await pool.connect();

  try {
    // Start transaction.

    await client.query("BEGIN");

    await client.query("SET CONSTRAINTS ALL DEFERRED");

    // ================= LOCK BOOKING =================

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
        FOR UPDATE
      `,
      [bookingId],
    );

    if (result.rows.length === 0) {
      throw new BookingError(404, "Booking not found", "booking_not_found");
    }

    const booking = result.rows[0];

    // Only pending bookings can be reviewed.

    if (booking.status !== "pending") {
      throw new BookingError(
        409,
        "Only pending bookings can be approved or rejected",
        "invalid_booking_status",
      );
    }

    // ================= APPROVAL VALIDATION =================

    if (newStatus === "approved") {
      // Lock the associated resources in a consistent order.

      const resourceResult = await client.query(
        `
          SELECT
            r.id,
            r.name,
            r.is_active
          FROM resources r
          WHERE EXISTS (
            SELECT 1
            FROM booking_items bi
            WHERE bi.resource_id = r.id
              AND bi.booking_id = $1::bigint
          )
          ORDER BY r.id
          FOR UPDATE OF r
        `,
        [bookingId],
      );

      if (resourceResult.rows.length === 0) {
        throw new BookingError(
          409,
          "Booking has no associated resources",
          "booking_items_missing",
        );
      }

      const inactiveResource = resourceResult.rows.find(
        (resource) => !resource.is_active,
      );

      if (inactiveResource) {
        throw new BookingError(
          409,
          `${inactiveResource.name} is currently inactive`,
          "inactive_resource",
        );
      }
    }

    // ================= UPDATE BOOKING =================

    const updatedResult = await client.query(
      `
        UPDATE bookings
        SET status = $2
        WHERE id = $1::bigint
          AND status = 'pending'
          AND (
            $2 <> 'approved'
            OR starts_at > clock_timestamp()
          )
        RETURNING
          id,
          user_id,
          purpose,
          starts_at,
          ends_at,
          status
      `,
      [bookingId, newStatus],
    );

    if (updatedResult.rows.length === 0) {
      throw new BookingError(
        409,
        "A booking cannot be approved after its start time",
        "booking_already_started",
      );
    }

    // ================= UPDATE BOOKING ITEMS =================

    await client.query(
      `
        UPDATE booking_items
        SET status = $2
        WHERE booking_id = $1::bigint
          AND status IS DISTINCT FROM $2
      `,
      [bookingId, newStatus],
    );

    // The existing PostgreSQL trigger checks maintenance.
    // The exclusion constraint checks overlapping bookings.

    // Retrieve complete updated booking information.

    const updatedBookings = await getAdminBookings(bookingId, client);

    // Commit both status changes.

    await client.query("COMMIT");

    try {
      await notifyBookingStatus(bookingId, newStatus);
    } catch (notificationError) {
      console.error(
        "Booking status notification failed:",
        notificationError.message,
      );
    }

    return updatedBookings[0];
  } catch (error) {
    // Undo all changes if anything fails.

    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Admin booking rollback error:", rollbackError);
    }

    // PostgreSQL scheduling conflict.

    if (error.code === "23P01") {
      throw new BookingError(
        409,
        "Booking conflicts with an existing reservation or maintenance schedule",
        "schedule_conflict",
      );
    }

    // Concurrent database transaction conflict.

    if (error.code === "40001" || error.code === "40P01") {
      throw new BookingError(
        409,
        "The booking was affected by another operation. Please refresh and try again.",
        "concurrent_update",
      );
    }

    throw error;
  } finally {
    client.release();
  }
}

// ================= APPROVE BOOKING =================

async function approveBooking(bookingId) {
  return updateBookingStatus(bookingId, "approved");
}

// ================= REJECT BOOKING =================

async function rejectBooking(bookingId) {
  return updateBookingStatus(bookingId, "rejected");
}

// ================= EXPORT FUNCTIONS =================

module.exports = {
  getAdminBookings,
  approveBooking,
  rejectBooking,
};
