const pool = require("../db");

function parseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

async function getCalendar(req, res) {
  try {
    const start = parseDate(req.query.start);
    const end = parseDate(req.query.end);
    if (!start || !end || end <= start || end - start > 45 * 86400000) {
      return res
        .status(400)
        .json({ message: "Provide a valid calendar range of up to 45 days" });
    }

    const values = [start.toISOString(), end.toISOString()];
    let ownerFilter = "";
    if (req.user.role !== "admin") {
      values.push(req.user.id);
      ownerFilter = `AND b.user_id = $3::bigint`;
    }
    const result = await pool.query(
      `SELECT b.id AS booking_id, b.user_id, b.purpose, b.starts_at, b.ends_at, b.status,
              r.id AS resource_id, r.name AS resource_name, r.resource_type, r.location,
              u.full_name AS booked_by, u.role AS booked_by_role
       FROM bookings b
       JOIN booking_items bi ON bi.booking_id = b.id
       JOIN resources r ON r.id = bi.resource_id
       JOIN users u ON u.id = b.user_id
       WHERE b.status IN ('approved', 'checked_in', 'completed')
         AND b.starts_at < $2::timestamptz
         AND b.ends_at > $1::timestamptz
         ${ownerFilter}
       ORDER BY b.starts_at ASC, r.name ASC`,
      values,
    );
    return res.json({ status: "success", events: result.rows });
  } catch (error) {
    console.error("Calendar query failed:", error.message);
    return res
      .status(500)
      .json({ message: "Unable to retrieve calendar schedule" });
  }
}

module.exports = { getCalendar };
