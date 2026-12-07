const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { getCalendar } = require("../controllers/calendar.controller");
const router = express.Router();
router.get("/", authenticate, getCalendar);
module.exports = router;
