const { registerUser, loginUser } = require("../services/auth.service");

async function register(req, res) {
  try {
    const { full_name, email, password, university_id } = req.body || {};

    if (
      typeof full_name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !full_name.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      email.trim().length > 150 ||
      full_name.trim().length > 100
    ) {
      return res.status(400).json({
        message: "Invalid name or email",
      });
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({
        message: "Password must be at least 8 characters and at most 72 bytes",
      });
    }

    if (
      university_id != null &&
      (typeof university_id !== "string" || university_id.trim().length > 30)
    ) {
      return res.status(400).json({
        message: "Invalid university ID",
      });
    }

    const user = await registerUser({
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      password,
      university_id: university_id?.trim() || null,
    });

    return res.status(201).json({
      status: "success",
      message: "Registration successful",
      user,
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Email or university ID already exists",
      });
    }

    console.error("Registration failed:", error.code);

    return res.status(500).json({
      message: "Registration failed",
    });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password ||
      email.trim().length > 150 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Valid email and password are required",
      });
    }

    const result = await loginUser(email.trim().toLowerCase(), password);

    if (!result) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Login successful",
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    console.error("Login failed:", error.code);

    return res.status(500).json({
      message: "Login failed",
    });
  }
}

function getProfile(req, res) {
  return res.status(200).json({
    status: "success",
    user: req.user,
  });
}

module.exports = { register, login, getProfile };
