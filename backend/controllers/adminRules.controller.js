const pool = require("../db");

async function getRules(req, res) {
  try {
    const result = await pool.query(
      `SELECT max_booking_minutes, advance_booking_days, no_show_grace_minutes, updated_at FROM booking_rules WHERE id = 1`,
    );
    if (!result.rows[0])
      return res
        .status(503)
        .json({ message: "Booking rules are not configured" });
    return res.json({ status: "success", rules: result.rows[0] });
  } catch (error) {
    console.error("Get booking rules failed:", error.message);
    return res
      .status(500)
      .json({ message: "Unable to retrieve booking rules" });
  }
}

async function updateRules(req, res) {
  const { max_booking_minutes, advance_booking_days, no_show_grace_minutes } =
    req.body || {};
  const values = [
    max_booking_minutes,
    advance_booking_days,
    no_show_grace_minutes,
  ];
  const limits = [
    [15, 1440],
    [1, 365],
    [0, 120],
  ];
  for (let i = 0; i < values.length; i += 1) {
    if (
      !Number.isInteger(values[i]) ||
      values[i] < limits[i][0] ||
      values[i] > limits[i][1]
    ) {
      return res
        .status(400)
        .json({
          message:
            "Provide valid integer values: booking duration 15–1440 minutes, advance booking 1–365 days, no-show grace 0–120 minutes",
        });
    }
  }
  try {
    const result = await pool.query(
      `UPDATE booking_rules SET max_booking_minutes = $1, advance_booking_days = $2,
       no_show_grace_minutes = $3, updated_by = $4, updated_at = NOW()
       WHERE id = 1
       RETURNING max_booking_minutes, advance_booking_days, no_show_grace_minutes, updated_at`,
      [...values, req.user.id],
    );
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, details) VALUES ($1, 'booking_rules_updated', 'booking_rules', $2::jsonb)`,
      [req.user.id, JSON.stringify(result.rows[0])],
    );
    return res.json({
      status: "success",
      message: "Booking rules updated",
      rules: result.rows[0],
    });
  } catch (error) {
    console.error("Update booking rules failed:", error.message);
    return res.status(500).json({ message: "Unable to update booking rules" });
  }
}

module.exports = { getRules, updateRules };
