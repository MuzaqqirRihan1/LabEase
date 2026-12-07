const pool = require("../db");

function validId(value) {
  return (
    typeof value === "string" &&
    /^[1-9]\d{0,18}$/.test(value) &&
    BigInt(value) <= 9223372036854775807n
  );
}

async function listUsers(req, res) {
  try {
    const values = [];
    const filters = [];
    if (
      req.query.role &&
      ["student", "teacher", "admin"].includes(req.query.role)
    ) {
      values.push(req.query.role);
      filters.push(`role = $${values.length}`);
    }
    if (req.query.status === "active" || req.query.status === "inactive") {
      values.push(req.query.status === "active");
      filters.push(`is_active = $${values.length}`);
    }
    if (req.query.search?.trim()) {
      values.push(`%${req.query.search.trim()}%`);
      filters.push(
        `(full_name ILIKE $${values.length} OR email ILIKE $${values.length} OR COALESCE(university_id, '') ILIKE $${values.length})`,
      );
    }
    const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
    const result = await pool.query(
      `SELECT id, full_name, email, university_id, role, is_active, created_at
       FROM users ${where} ORDER BY created_at DESC, id DESC LIMIT 500`,
      values,
    );
    return res.json({ status: "success", users: result.rows });
  } catch (error) {
    console.error("List users failed:", error.message);
    return res.status(500).json({ message: "Unable to retrieve users" });
  }
}

async function updateUserRole(req, res) {
  const { id } = req.params;
  const { role } = req.body || {};
  if (!validId(id)) return res.status(400).json({ message: "Invalid user ID" });
  if (!["student", "teacher", "admin"].includes(role))
    return res
      .status(400)
      .json({ message: "Role must be student, teacher or admin" });
  if (String(req.user.id) === id && role !== "admin")
    return res
      .status(409)
      .json({ message: "You cannot remove your own administrator role" });
  try {
    if (role !== "admin") {
      const target = await pool.query(
        `SELECT role, is_active FROM users WHERE id = $1::bigint`,
        [id],
      );
      if (target.rows[0]?.role === "admin" && target.rows[0]?.is_active) {
        const admins = await pool.query(
          `SELECT COUNT(*)::int AS count FROM users WHERE role = 'admin' AND is_active = TRUE`,
        );
        if (admins.rows[0].count <= 1)
          return res
            .status(409)
            .json({
              message: "The last active administrator cannot be demoted",
            });
      }
    }
    const result = await pool.query(
      `UPDATE users SET role = $2 WHERE id = $1::bigint
       RETURNING id, full_name, email, university_id, role, is_active, created_at`,
      [id, role],
    );
    if (!result.rows[0])
      return res.status(404).json({ message: "User not found" });
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details) VALUES ($1, 'user_role_updated', 'user', $2, $3::jsonb)`,
      [req.user.id, id, JSON.stringify({ role })],
    );
    return res.json({ status: "success", user: result.rows[0] });
  } catch (error) {
    console.error("Update user role failed:", error.message);
    return res.status(500).json({ message: "Unable to update user role" });
  }
}

async function updateUserStatus(req, res) {
  const { id } = req.params;
  const { is_active } = req.body || {};
  if (!validId(id)) return res.status(400).json({ message: "Invalid user ID" });
  if (typeof is_active !== "boolean")
    return res.status(400).json({ message: "is_active must be true or false" });
  if (String(req.user.id) === id && !is_active)
    return res
      .status(409)
      .json({ message: "You cannot deactivate your own account" });
  try {
    if (!is_active) {
      const target = await pool.query(
        `SELECT role FROM users WHERE id = $1::bigint`,
        [id],
      );
      if (target.rows[0]?.role === "admin") {
        const admins = await pool.query(
          `SELECT COUNT(*)::int AS count FROM users WHERE role = 'admin' AND is_active = TRUE`,
        );
        if (admins.rows[0].count <= 1)
          return res
            .status(409)
            .json({
              message: "The last active administrator cannot be deactivated",
            });
      }
    }
    const result = await pool.query(
      `UPDATE users SET is_active = $2 WHERE id = $1::bigint
       RETURNING id, full_name, email, university_id, role, is_active, created_at`,
      [id, is_active],
    );
    if (!result.rows[0])
      return res.status(404).json({ message: "User not found" });
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details) VALUES ($1, 'user_status_updated', 'user', $2, $3::jsonb)`,
      [req.user.id, id, JSON.stringify({ is_active })],
    );
    return res.json({ status: "success", user: result.rows[0] });
  } catch (error) {
    console.error("Update user status failed:", error.message);
    return res.status(500).json({ message: "Unable to update user status" });
  }
}

module.exports = { listUsers, updateUserRole, updateUserStatus };
