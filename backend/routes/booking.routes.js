const express = require("express");
const {
  submitBooking,
  listBookingRules,
  listMyBookings,
  getBookingDetails,
  cancelMyBooking,
  updateMyBooking,
} = require("../controllers/booking.controller");
const { issueQr } = require("../controllers/qrCheckIn.controller");
const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();
router.get("/rules", authenticate, listBookingRules);
router.get("/my", authenticate, listMyBookings);
router.post("/", authenticate, submitBooking);
router.post("/:id/qr", authenticate, issueQr);
router.patch("/:id", authenticate, updateMyBooking);
router.get("/:id", authenticate, getBookingDetails);
router.patch("/:id/cancel", authenticate, cancelMyBooking);
module.exports = router;
