const express = require("express");

const {
  register,
  login,
  getProfile,
} = require("../controllers/auth.controller");

const { authenticate } = require("../middleware/auth.middleware");

const { authorize } = require("../middleware/role.middleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

router.get("/me", authenticate, getProfile);

// Admin-only test endpoint
router.get("/admin-test", authenticate, authorize("admin"), (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Admin access granted",
  });
});

module.exports = router;
