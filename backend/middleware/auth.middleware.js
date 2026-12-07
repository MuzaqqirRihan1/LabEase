const jwt = require("jsonwebtoken");
const pool = require("../db");

async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const match = authHeader.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return res.status(401).json({
      message: "Authentication token required",
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      message: "Authentication configuration error",
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(match[1], process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }

  try {
    const result = await pool.query(
      `SELECT id, full_name, email, university_id,
              role, is_active
       FROM users
       WHERE id = $1`,
      [decoded.sub],
    );

    const user = result.rows[0];

    if (!user || !user.is_active) {
      return res.status(401).json({
        message: "User account unavailable",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Authentication failed:", error.code);

    return res.status(500).json({
      message: "Authentication failed",
    });
  }
}

module.exports = { authenticate };
