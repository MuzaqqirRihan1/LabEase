const pool = require("../db");
const { notifyUser } = require("./notification.service");

async function sendUpcomingReminders() {
  const result = await pool.query(
    `SELECT b.id, b.user_id, b.starts_at, b.purpose,
            u.full_name,
            COALESCE(string_agg(r.name, ', ' ORDER BY r.name), 'reserved resource') AS resources
     FROM bookings b
     JOIN users u ON u.id = b.user_id AND u.is_active = TRUE
     LEFT JOIN booking_items bi ON bi.booking_id = b.id
     LEFT JOIN resources r ON r.id = bi.resource_id
     WHERE b.status = 'approved'
       AND b.starts_at > NOW()
       AND b.starts_at <= NOW() + INTERVAL '30 minutes'
       AND NOT EXISTS (
         SELECT 1 FROM notifications n
         WHERE n.booking_id = b.id AND n.user_id = b.user_id
           AND n.notification_type = 'booking_reminder'
       )
     GROUP BY b.id, u.full_name
     ORDER BY b.starts_at ASC
     LIMIT 100`,
  );

  for (const booking of result.rows) {
    const when = new Date(booking.starts_at).toLocaleString("en-GB", {
      timeZone: "Asia/Dhaka",
    });
    try {
      await notifyUser({
        userId: booking.user_id,
        bookingId: booking.id,
        title: "Upcoming booking reminder",
        message: `Reminder: your booking #${booking.id} for ${booking.resources} starts at ${when} (Dhaka time).`,
        type: "booking_reminder",
        emailSubject: "LabEase: Booking reminder",
        emailText: `Hello ${booking.full_name}, your booking for ${booking.resources} starts at ${when} (Dhaka time). Purpose: ${booking.purpose}`,
      });
    } catch (error) {
      console.error(
        `Reminder for booking ${booking.id} failed:`,
        error.message,
      );
    }
  }
  return result.rowCount;
}

async function releaseNoShowBookings() {
  const client = await pool.connect();
  let noShows = [];
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `WITH candidates AS (
         SELECT b.id
         FROM bookings b
         WHERE b.status = 'approved'
           AND b.starts_at + make_interval(mins => COALESCE((SELECT no_show_grace_minutes FROM booking_rules WHERE id = 1), 15)) <= NOW()
           AND NOT EXISTS (SELECT 1 FROM check_ins ci WHERE ci.booking_id = b.id)
         ORDER BY b.starts_at ASC
         FOR UPDATE SKIP LOCKED
         LIMIT 100
       ), updated AS (
         UPDATE bookings b
         SET status = 'no_show', qr_token_hash = NULL, qr_token_expires_at = NULL
         FROM candidates c
         WHERE b.id = c.id AND b.status = 'approved'
         RETURNING b.id, b.user_id, b.starts_at, b.purpose
       )
       SELECT u.*, usr.full_name, usr.email,
              COALESCE((SELECT string_agg(r.name, ', ' ORDER BY r.name)
                        FROM booking_items bi JOIN resources r ON r.id = bi.resource_id
                        WHERE bi.booking_id = u.id), 'reserved resource') AS resources
       FROM updated u JOIN users usr ON usr.id = u.user_id`,
    );
    noShows = result.rows;
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }

  for (const booking of noShows) {
    try {
      await notifyUser({
        userId: booking.user_id,
        bookingId: booking.id,
        title: "Booking released due to no-show",
        message: `Booking #${booking.id} for ${booking.resources} was released because check-in was not recorded within the allowed grace period.`,
        type: "no_show",
        emailSubject: "LabEase: Booking slot released",
      });
    } catch (error) {
      console.error(
        `No-show notification for booking ${booking.id} failed:`,
        error.message,
      );
    }
  }
  return noShows.length;
}

module.exports = { sendUpcomingReminders, releaseNoShowBookings };
