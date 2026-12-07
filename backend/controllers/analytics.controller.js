const pool = require("../db");

function validDate(value) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
    ? null
    : date;
}

async function getAnalytics(req, res) {
  try {
    const to = validDate(req.query.to) || new Date();
    const defaultFrom = new Date(to.getTime() - 29 * 86400000);
    const from = validDate(req.query.from) || defaultFrom;
    if (from >= to || to - from > 366 * 86400000) {
      return res
        .status(400)
        .json({ message: "Choose a valid reporting range of up to one year" });
    }
    const params = [
      from.toISOString(),
      new Date(to.getTime() + 86400000).toISOString(),
    ];

    const [summary, byResource, byDay, byHour] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::int AS total_bookings,
                COUNT(*) FILTER (WHERE status = 'approved')::int AS approved_bookings,
                COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_bookings,
                COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_bookings,
                COUNT(*) FILTER (WHERE status = 'no_show')::int AS no_show_bookings,
                COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_bookings,
                COALESCE(SUM(EXTRACT(EPOCH FROM (ends_at - starts_at)) / 3600)
                  FILTER (WHERE status IN ('approved','checked_in','completed')), 0)::numeric(12,2) AS booked_hours
         FROM bookings WHERE starts_at >= $1::timestamptz AND starts_at < $2::timestamptz`,
        params,
      ),
      pool.query(
        `SELECT r.id, r.name, r.resource_type, r.location,
                COUNT(DISTINCT b.id)::int AS booking_count,
                COALESCE(SUM(EXTRACT(EPOCH FROM (bi.ends_at - bi.starts_at)) / 3600), 0)::numeric(12,2) AS booked_hours
         FROM resources r
         LEFT JOIN booking_items bi ON bi.resource_id = r.id
           AND bi.starts_at >= $1::timestamptz AND bi.starts_at < $2::timestamptz
           AND bi.status IN ('approved','checked_in','completed')
         LEFT JOIN bookings b ON b.id = bi.booking_id
         GROUP BY r.id, r.name, r.resource_type, r.location
         ORDER BY booking_count DESC, booked_hours DESC, r.name ASC`,
        params,
      ),
      pool.query(
        `SELECT TO_CHAR(starts_at AT TIME ZONE 'Asia/Dhaka', 'YYYY-MM-DD') AS day,
                COUNT(*)::int AS bookings
         FROM bookings
         WHERE starts_at >= $1::timestamptz AND starts_at < $2::timestamptz
           AND status IN ('approved','checked_in','completed')
         GROUP BY day ORDER BY day`,
        params,
      ),
      pool.query(
        `SELECT EXTRACT(HOUR FROM starts_at AT TIME ZONE 'Asia/Dhaka')::int AS hour,
                COUNT(*)::int AS bookings
         FROM bookings
         WHERE starts_at >= $1::timestamptz AND starts_at < $2::timestamptz
           AND status IN ('approved','checked_in','completed')
         GROUP BY hour ORDER BY hour`,
        params,
      ),
    ]);

    const resources = byResource.rows;
    return res.json({
      status: "success",
      range: {
        from: from.toISOString().slice(0, 10),
        to: to.toISOString().slice(0, 10),
      },
      summary: summary.rows[0],
      most_used_resources: resources
        .filter((item) => Number(item.booking_count) > 0)
        .slice(0, 5),
      least_used_resources: [...resources]
        .sort(
          (a, b) =>
            Number(a.booking_count) - Number(b.booking_count) ||
            Number(a.booked_hours) - Number(b.booked_hours),
        )
        .slice(0, 5),
      resource_usage: resources,
      busiest_days: byDay.rows,
      busiest_hours: byHour.rows,
    });
  } catch (error) {
    console.error("Analytics query failed:", error.message);
    return res
      .status(500)
      .json({ message: "Unable to retrieve usage analytics" });
  }
}

module.exports = { getAnalytics };
