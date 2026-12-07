const {
  getAdminBookings,
  approveBooking,
  rejectBooking,
} = require("../services/admin.service");

const { BookingError } = require("../services/booking.service");

// ================= VALIDATE BOOKING ID =================

function isValidBookingId(id) {
  return (
    typeof id === "string" &&
    /^[1-9]\d{0,18}$/.test(id) &&
    BigInt(id) <= 9223372036854775807n
  );
}

// ================= HANDLE ADMIN ERRORS =================

function handleAdminError(res, error) {
  if (error instanceof BookingError) {
    return res.status(error.status).json({
      message: error.message,
      reason: error.reason,
    });
  }

  console.error("Admin booking error:", error);

  return res.status(500).json({
    message: "Admin booking operation failed",
  });
}

// ================= GET ALL BOOKINGS =================

async function listBookings(req, res) {
  try {
    const bookings = await getAdminBookings();

    return res.status(200).json({
      status: "success",
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return handleAdminError(res, error);
  }
}

// ================= GET BOOKING DETAILS =================

async function getBookingDetails(req, res) {
  try {
    const { id } = req.params;

    if (!isValidBookingId(id)) {
      return res.status(400).json({
        message: "Invalid booking ID",
      });
    }

    const bookings = await getAdminBookings(id);

    if (bookings.length === 0) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      status: "success",
      booking: bookings[0],
    });
  } catch (error) {
    return handleAdminError(res, error);
  }
}

// ================= APPROVE BOOKING =================

async function approveBookingRequest(req, res) {
  try {
    const { id } = req.params;

    if (!isValidBookingId(id)) {
      return res.status(400).json({
        message: "Invalid booking ID",
      });
    }

    const booking = await approveBooking(id);

    return res.status(200).json({
      status: "success",
      message: "Booking approved successfully",
      booking,
    });
  } catch (error) {
    return handleAdminError(res, error);
  }
}

// ================= REJECT BOOKING =================

async function rejectBookingRequest(req, res) {
  try {
    const { id } = req.params;

    if (!isValidBookingId(id)) {
      return res.status(400).json({
        message: "Invalid booking ID",
      });
    }

    const booking = await rejectBooking(id);

    return res.status(200).json({
      status: "success",
      message: "Booking rejected successfully",
      booking,
    });
  } catch (error) {
    return handleAdminError(res, error);
  }
}

// ================= EXPORT FUNCTIONS =================

module.exports = {
  listBookings,
  getBookingDetails,
  approveBookingRequest,
  rejectBookingRequest,
};
