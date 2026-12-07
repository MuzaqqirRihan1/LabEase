const {
  getResources,
  getResourceAvailability,
} = require("../services/resource.service");

// ================= LIST RESOURCES =================

async function listResources(req, res) {
  try {
    const { type } = req.query;

    if (type !== undefined && type !== "lab" && type !== "equipment") {
      return res.status(400).json({
        message: "Invalid resource type",
      });
    }

    const resources = await getResources(type);

    return res.status(200).json({
      status: "success",
      count: resources.length,
      resources,
    });
  } catch (error) {
    console.error("List resources error:", error);

    return res.status(500).json({
      message: "Failed to retrieve resources",
    });
  }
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

// ================= CHECK AVAILABILITY =================

async function checkAvailability(req, res) {
  try {
    const { id } = req.params;

    const { starts_at, ends_at } = req.query;

    // Validate resource ID

    if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) {
      return res.status(400).json({
        message: "Invalid resource ID",
      });
    }

    // Check required timestamps

    if (!starts_at || !ends_at) {
      return res.status(400).json({
        message: "starts_at and ends_at are required",
      });
    }

    // Validate date and time format

    const start = parseTimestamp(starts_at);
    const end = parseTimestamp(ends_at);

    if (!start || !end) {
      return res.status(400).json({
        message: "Invalid date or time. Use ISO 8601 with a timezone.",
      });
    }

    // End time must be after start time

    if (end <= start) {
      return res.status(400).json({
        message: "End time must be after start time",
      });
    }

    // Check database availability

    const availability = await getResourceAvailability(
      id,
      start.toISOString(),
      end.toISOString(),
    );

    // Resource does not exist

    if (!availability) {
      return res.status(404).json({
        message: "Resource not found",
      });
    }

    // Successful availability response

    return res.status(200).json({
      status: "success",
      ...availability,
    });
  } catch (error) {
    console.error("Check availability error:", error);

    return res.status(500).json({
      message: "Failed to check resource availability",
    });
  }
}

// ================= EXPORT CONTROLLERS =================

module.exports = {
  listResources,
  checkAvailability,
};
