const crypto = require("crypto");
const pool = require("../db");

function validId(value) {
  return (
    typeof value === "string" &&
    /^[1-9]\d{0,18}$/.test(value) &&
    BigInt(value) <= 9223372036854775807n
  );
}
function tokenHash(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}
function equalHash(a, b) {
  if (!a || !b) return false;
  const left = Buffer.from(String(a), "hex");
  const right = Buffer.from(String(b), "hex");
  return (
    left.length === 32 &&
    right.length === 32 &&
    crypto.timingSafeEqual(left, right)
  );
}

async function issueQr(req, res) {
  const bookingId = req.params.id;
  if (!validId(bookingId))
    return res.status(400).json({ message: "Invalid booking ID" });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT id, user_id, status, starts_at, ends_at FROM bookings
       WHERE id = $1::bigint AND user_id = $2::bigint FOR UPDATE`,
      [bookingId, req.user.id],
    );
    const booking = result.rows[0];
    if (!booking) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.status !== "approved") {
      await client.query("ROLLBACK");
      return res
        .status(409)
        .json({ message: "A QR code is available only for approved bookings" });
    }
    if (new Date(booking.ends_at).getTime() <= Date.now()) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "This booking has ended" });
    }
    const token = crypto.randomBytes(32).toString("hex");
    const updated = await client.query(
      `UPDATE bookings SET qr_token_hash = $2, qr_token_expires_at = $3::timestamptz
       WHERE id = $1::bigint RETURNING id, qr_token_expires_at`,
      [bookingId, tokenHash(token), booking.ends_at],
    );
    await client.query("COMMIT");
    return res.json({
      status: "success",
      qr: {
        booking_id: updated.rows[0].id,
        token,
        expires_at: updated.rows[0].qr_token_expires_at,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Generate QR failed:", error.message);
    return res
      .status(500)
      .json({ message: "Unable to generate booking QR code" });
  } finally {
    client.release();
  }
}

async function scanQr(req, res) {
  const { booking_id, token } = req.body || {};
  if (
    !validId(String(booking_id || "")) ||
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/i.test(token)
  ) {
    return res.status(400).json({ message: "Invalid booking QR payload" });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT id, user_id, purpose, starts_at, ends_at, status, qr_token_hash, qr_token_expires_at
       FROM bookings WHERE id = $1::bigint FOR UPDATE`,
      [booking_id],
    );
    const booking = result.rows[0];
    if (!booking) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.status === "checked_in") {
      await client.query("ROLLBACK");
      return res
        .status(409)
        .json({ message: "This booking has already been checked in" });
    }
    if (booking.status !== "approved") {
      await client.query("ROLLBACK");
      return res
        .status(409)
        .json({ message: "Only approved bookings can be checked in" });
    }
    if (!equalHash(tokenHash(token), booking.qr_token_hash)) {
      await client.query("ROLLBACK");
      return res.status(401).json({ message: "Invalid or replaced QR code" });
    }
    if (
      !booking.qr_token_expires_at ||
      new Date(booking.qr_token_expires_at).getTime() <= Date.now()
    ) {
      await client.query("ROLLBACK");
      return res.status(410).json({ message: "QR code has expired" });
    }

    const ruleResult = await client.query(
      `SELECT no_show_grace_minutes FROM booking_rules WHERE id = 1`,
    );
    const grace = Number(ruleResult.rows[0]?.no_show_grace_minutes ?? 15);
    const now = Date.now();
    const starts = new Date(booking.starts_at).getTime();
    const ends = new Date(booking.ends_at).getTime();
    if (now < starts - 15 * 60 * 1000) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "Check-in opens 15 minutes before the booking starts",
      });
    }
    if (now > starts + grace * 60 * 1000) {
      await client.query("ROLLBACK");
      return res
        .status(410)
        .json({ message: "The check-in grace period has ended" });
    }
    if (now > ends) {
      await client.query("ROLLBACK");
      return res.status(410).json({ message: "The booking period has ended" });
    }

    const checkInResult = await client.query(
      `INSERT INTO check_ins (
      booking_id,
      checked_in_by,
      notes
   )
   VALUES ($1::bigint, $2::bigint, 'Verified using booking QR code')
   RETURNING checked_in_at`,
      [booking_id, req.user.id],
    );

    const updated = await client.query(
      `UPDATE bookings SET status = 'checked_in', qr_token_hash = NULL, qr_token_expires_at = NULL
       WHERE id = $1::bigint AND status = 'approved'
       RETURNING id, user_id, purpose, starts_at, ends_at, status`,
      [booking_id],
    );
    await client.query("COMMIT");
    return res.json({
      status: "success",
      message: "Booking check-in completed",
      booking: {
        ...updated.rows[0],
        checked_in_at: checkInResult.rows[0].checked_in_at,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error.code === "23505")
      return res
        .status(409)
        .json({ message: "This booking has already been checked in" });
    console.error("QR check-in failed:", error.message);
    return res
      .status(500)
      .json({ message: "Unable to complete booking check-in" });
  } finally {
    client.release();
  }
}

module.exports = { issueQr, scanQr };
