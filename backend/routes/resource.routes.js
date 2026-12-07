const express = require("express");

const {
  listResources,
  checkAvailability,
} = require("../controllers/resource.controller");

const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/", authenticate, listResources);
router.get("/:id/availability", authenticate, checkAvailability);

module.exports = router;
