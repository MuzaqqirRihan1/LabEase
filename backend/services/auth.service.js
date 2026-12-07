const { generateToken } = require("../utils/jwt");
const bcrypt = require("bcrypt");
const pool = require("../db");

async function registerUser({ full_name, email, password, university_id }) {
  const passwordHash = await bcrypt.hash(password, 12);

  const result = await pool.query(
    `INSERT INTO users
      (full_name, email, password_hash, university_id, role)
     VALUES ($1, $2, $3, $4, 'student')
     RETURNING id, full_name, email, university_id, role, created_at`,
    [full_name, email, passwordHash, university_id],
  );

  return result.rows[0];
}

async function loginUser(email, password) {
  const result = await pool.query(
    `SELECT id, full_name, email, university_id,
            password_hash, role, is_active
     FROM users
     WHERE LOWER(email) = $1`,
    [email],
  );

  const user = result.rows[0];

  if (!user || !user.is_active) {
    return null;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);

  if (!isPasswordValid) {
    return null;
  }

  const token = generateToken(user);

  return {
    token,
    user: {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      university_id: user.university_id,
      role: user.role,
    },
  };
}

module.exports = { registerUser, loginUser };
