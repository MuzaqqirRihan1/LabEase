const {
  createBooking,
  getBookingRules,
  getMyBookings,
  cancelBooking,
  updateTeacherBooking,
  BookingError,
} = require("../services/booking.service");

// ================= VALIDATE RESOURCE ID =================

function isValidResourceId(value) {
  if (typeof value !== "string" && typeof value !== "number") {
    return false;
  }

  if (typeof value === "number" && !Number.isSafeInteger(value)) {
    return false;
  }

  const id = String(value);

  return /^[1-9]\d{0,18}$/.test(id) && BigInt(id) <= 9223372036854775807n;
}

// ================= VALIDATE BOOKING ID =================

function isValidBookingId(id) {
  return (
    typeof id === "string" &&
    /^[1-9]\d{0,18}$/.test(id) &&
    BigInt(id) <= 9223372036854775807n
  );
}

// ================= CHECK BOOKING ACCESS =================

function hasBookingAccess(req) {
  return ["student", "teacher"].includes(req.user?.role);
}

// ================= VALIDATE TIMESTAMP =================

function parseTimestamp(value) {
  if (typeof value !== "string") {
    return null;
  }

  const format =
    /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

  if (!format.test(value)) {
    return null;
  }

  const date = new Date(value);

  const calendarDate = new Date(`${value.slice(0, 10)}T00:00:00Z`);

  if (Number.isNaN(date.getTime()) || Number.isNaN(calendarDate.getTime())) {
    return null;
  }

  if (calendarDate.toISOString().slice(0, 10) !== value.slice(0, 10)) {
    return null;
  }

  return date;
}

// ================= SUBMIT BOOKING =================

async function submitBooking(req, res) {
  try {
    const userId = req.user?.id ?? req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    // Both students and teachers can book.

    if (!hasBookingAccess(req)) {
      return res.status(403).json({
        message: "Student or teacher access required",
      });
    }

    const { resource_id, resource_ids, purpose, starts_at, ends_at } =
      req.body || {};

    // ================= VALIDATE RESOURCE INPUT =================

    if (resource_id !== undefined && resource_ids !== undefined) {
      return res.status(400).json({
        message: "Provide resource_id or resource_ids, not both",
        reason: "ambiguous_resource_input",
      });
    }

    let resourceInput;

    if (resource_ids !== undefined) {
      if (!Array.isArray(resource_ids) || resource_ids.length === 0) {
        return res.status(400).json({
          message: "At least one resource ID is required",
          reason: "invalid_resource_ids",
        });
      }

      if (!resource_ids.every(isValidResourceId)) {
        return res.status(400).json({
          message: "One or more resource IDs are invalid",
          reason: "invalid_resource_id",
        });
      }

      resourceInput = {
        resourceIds: resource_ids.map(String),
      };
    } else {
      if (!isValidResourceId(resource_id)) {
        return res.status(400).json({
          message: "Invalid resource ID",
          reason: "invalid_resource_id",
        });
      }

      resourceInput = {
        resourceId: String(resource_id),
      };
    }

    // ================= VALIDATE PURPOSE =================

    if (typeof purpose !== "string" || !purpose.trim()) {
      return res.status(400).json({
        message: "Booking purpose is required",
      });
    }

    if (purpose.trim().length > 500) {
      return res.status(400).json({
        message: "Booking purpose must not exceed 500 characters",
      });
    }

    // ================= VALIDATE TIMESTAMPS =================

    if (!starts_at || !ends_at) {
      return res.status(400).json({
        message: "starts_at and ends_at are required",
      });
    }

    const start = parseTimestamp(starts_at);
    const end = parseTimestamp(ends_at);

    if (!start || !end) {
      return res.status(400).json({
        message: "Invalid date or time. Use ISO 8601 with a timezone.",
      });
    }

    if (end <= start) {
      return res.status(400).json({
        message: "End time must be after start time",
      });
    }

    if (start.getTime() <= Date.now()) {
      return res.status(400).json({
        message: "Booking start time must be in the future",
      });
    }

    // ================= CREATE BOOKING =================

    const booking = await createBooking({
      userId,
      ...resourceInput,
      purpose: purpose.trim(),
      startsAt: start.toISOString(),
      endsAt: end.toISOString(),
    });

    return res.status(201).json({
      status: "success",
      message: "Booking request submitted successfully",
      booking,
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return res.status(error.status).json({
        message: error.message,
        reason: error.reason,
        ...(error.suggestions?.length
          ? { suggestions: error.suggestions }
          : {}),
      });
    }

    console.error("Submit booking error:", error);

    return res.status(500).json({
      message: "Failed to create booking",
    });
  }
}

// ================= LIST BOOKING RULES =================

async function listBookingRules(req, res) {
  try {
    const rules = await getBookingRules();

    return res.status(200).json({
      status: "success",
      rules,
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return res.status(error.status).json({
        message: error.message,
        reason: error.reason,
        ...(error.suggestions?.length
          ? { suggestions: error.suggestions }
          : {}),
      });
    }

    console.error("Booking rules error:", error);

    return res.status(500).json({
      message: "Failed to retrieve booking rules",
    });
  }
}

// ================= LIST PERSONAL BOOKINGS =================

async function listMyBookings(req, res) {
  try {
    const userId = req.user?.id ?? req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (!hasBookingAccess(req)) {
      return res.status(403).json({
        message: "Student or teacher access required",
      });
    }

    const bookings = await getMyBookings(userId);

    return res.status(200).json({
      status: "success",
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return res.status(error.status).json({
        message: error.message,
        reason: error.reason,
      });
    }

    console.error("List bookings error:", error);

    return res.status(500).json({
      message: "Failed to retrieve bookings",
    });
  }
}

// ================= GET BOOKING DETAILS =================

async function getBookingDetails(req, res) {
  try {
    const userId = req.user?.id ?? req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (!hasBookingAccess(req)) {
      return res.status(403).json({
        message: "Student or teacher access required",
      });
    }

    const { id } = req.params;

    if (!isValidBookingId(id)) {
      return res.status(400).json({
        message: "Invalid booking ID",
      });
    }

    const bookings = await getMyBookings(userId, id);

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
    if (error instanceof BookingError) {
      return res.status(error.status).json({
        message: error.message,
        reason: error.reason,
      });
    }

    console.error("Booking details error:", error);

    return res.status(500).json({
      message: "Failed to retrieve booking details",
    });
  }
}

// ================= CANCEL PERSONAL BOOKING =================

async function cancelMyBooking(req, res) {
  try {
    const userId = req.user?.id ?? req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (!hasBookingAccess(req)) {
      return res.status(403).json({
        message: "Student or teacher access required",
      });
    }

    const { id } = req.params;

    if (!isValidBookingId(id)) {
      return res.status(400).json({
        message: "Invalid booking ID",
      });
    }

    const booking = await cancelBooking(userId, id);

    return res.status(200).json({
      status: "success",
      message: "Booking cancelled successfully",
      booking,
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return res.status(error.status).json({
        message: error.message,
        reason: error.reason,
      });
    }

    console.error("Cancel booking error:", error);

    return res.status(500).json({
      message: "Failed to cancel booking",
    });
  }
}

// ================= UPDATE TEACHER BOOKING =================

async function updateMyBooking(req, res) {
  try {
    const userId = req.user?.id ?? req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (req.user?.role !== "teacher") {
      return res.status(403).json({
        message: "Teacher access required",
      });
    }

    const { id } = req.params;

    if (!isValidBookingId(id)) {
      return res.status(400).json({
        message: "Invalid booking ID",
      });
    }

    const { resource_ids, purpose, starts_at, ends_at } = req.body || {};

    if (
      !Array.isArray(resource_ids) ||
      resource_ids.length === 0 ||
      !resource_ids.every(isValidResourceId)
    ) {
      return res.status(400).json({
        message: "Valid resource IDs are required",
      });
    }

    if (typeof purpose !== "string" || !purpose.trim()) {
      return res.status(400).json({
        message: "Booking purpose is required",
      });
    }

    if (purpose.trim().length > 500) {
      return res.status(400).json({
        message: "Booking purpose must not exceed 500 characters",
      });
    }

    const start = parseTimestamp(starts_at);
    const end = parseTimestamp(ends_at);

    if (!start || !end || end <= start) {
      return res.status(400).json({
        message: "Invalid booking date or time",
      });
    }

    if (start.getTime() <= Date.now()) {
      return res.status(400).json({
        message: "Booking must start in the future",
      });
    }

    const booking = await updateTeacherBooking({
      userId,
      bookingId: id,
      resourceIds: resource_ids.map(String),
      purpose: purpose.trim(),
      startsAt: start.toISOString(),
      endsAt: end.toISOString(),
    });

    return res.status(200).json({
      status: "success",
      message: "Booking updated successfully",
      booking,
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return res.status(error.status).json({
        message: error.message,
        reason: error.reason,
        ...(error.suggestions?.length
          ? { suggestions: error.suggestions }
          : {}),
      });
    }

    console.error("Update booking error:", error);

    return res.status(500).json({
      message: "Failed to update booking",
    });
  }
}

// ================= EXPORT =================

module.exports = {
  submitBooking,
  listBookingRules,
  listMyBookings,
  getBookingDetails,
  cancelMyBooking,
  updateMyBooking,
};
