const {
  defaultWindow,
  getEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  updateEquipmentStatus,
} = require("../services/adminEquipment.service");

const { BookingError } = require("../services/booking.service");

// ================= VALIDATE EQUIPMENT ID =================

function isValidEquipmentId(id) {
  return (
    typeof id === "string" &&
    /^[1-9]\d{0,18}$/.test(id) &&
    BigInt(id) <= 9223372036854775807n
  );
}

// ================= HANDLE ERRORS =================

function handleEquipmentError(res, error) {
  if (error instanceof BookingError) {
    return res.status(error.status).json({
      message: error.message,
      reason: error.reason,
    });
  }

  if (error.code === "23505") {
    return res.status(409).json({
      message: "A conflicting equipment record already exists",

      reason: "duplicate_resource",
    });
  }

  if (
    error.code === "23514" ||
    error.code === "22001" ||
    error.code === "22003"
  ) {
    return res.status(400).json({
      message: "Equipment information violates a database constraint",

      reason: "invalid_equipment_data",
    });
  }

  if (error.code === "40001" || error.code === "40P01") {
    return res.status(409).json({
      message:
        "Another operation affected this equipment. Please refresh and try again.",

      reason: "concurrent_update",
    });
  }

  console.error("Admin equipment operation failed:", error);

  return res.status(500).json({
    message: "Equipment operation failed",
  });
}

// ================= VALIDATE AVAILABILITY WINDOW =================

function validateWindow(query) {
  const { starts_at, ends_at } = query;

  // Default to the next hour.

  if (starts_at === undefined && ends_at === undefined) {
    return defaultWindow();
  }

  if (typeof starts_at !== "string" || typeof ends_at !== "string") {
    throw new BookingError(
      400,
      "starts_at and ends_at are required together",
      "invalid_availability_window",
    );
  }

  // Require ISO timestamps with an explicit time zone.

  const timestampPattern =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

  if (!timestampPattern.test(starts_at) || !timestampPattern.test(ends_at)) {
    throw new BookingError(
      400,
      "Use ISO date and time values with a time zone",
      "invalid_availability_window",
    );
  }

  const start = new Date(starts_at);
  const end = new Date(ends_at);

  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end.getTime() <= start.getTime()
  ) {
    throw new BookingError(
      400,
      "End time must be after a valid start time",
      "invalid_availability_window",
    );
  }

  return {
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
  };
}

// ================= VALIDATE EQUIPMENT DATA =================

function validateEquipmentData(body, partial = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new BookingError(400, "Invalid request body");
  }

  const allowedFields = ["name", "description", "location"];

  const unknownFields = Object.keys(body).filter(
    (field) => !allowedFields.includes(field),
  );

  if (unknownFields.length > 0) {
    throw new BookingError(
      400,
      `Unsupported fields: ${unknownFields.join(", ")}`,
    );
  }

  const changes = {};

  // Equipment name.

  if (!partial || body.name !== undefined) {
    if (
      typeof body.name !== "string" ||
      body.name.trim().length === 0 ||
      body.name.trim().length > 150
    ) {
      throw new BookingError(
        400,
        "Equipment name must contain 1–150 characters",
      );
    }

    changes.name = body.name.trim();
  }

  // Equipment location.

  if (!partial || body.location !== undefined) {
    if (
      typeof body.location !== "string" ||
      body.location.trim().length === 0 ||
      body.location.trim().length > 150
    ) {
      throw new BookingError(400, "Location must contain 1–150 characters");
    }

    changes.location = body.location.trim();
  }

  // Equipment description.

  if (body.description !== undefined) {
    if (
      typeof body.description !== "string" ||
      body.description.trim().length > 2000
    ) {
      throw new BookingError(
        400,
        "Description must not exceed 2000 characters",
      );
    }

    changes.description = body.description.trim();
  } else if (!partial) {
    changes.description = "";
  }

  if (partial && Object.keys(changes).length === 0) {
    throw new BookingError(400, "No equipment changes provided");
  }

  return changes;
}

// ================= LIST EQUIPMENT =================

async function listEquipment(req, res) {
  try {
    const window = validateWindow(req.query);

    const equipment = await getEquipment(null, window);

    const summary = {
      total_units: equipment.length,

      active_units: equipment.filter((item) => item.is_active).length,

      free_units: equipment.filter((item) => item.available).length,

      under_maintenance: equipment.filter((item) => item.under_maintenance)
        .length,

      booked_units: equipment.filter((item) => item.status === "booked").length,

      inactive_units: equipment.filter((item) => !item.is_active).length,
    };

    return res.status(200).json({
      status: "success",

      count: equipment.length,

      availability_window: window,

      summary,

      equipment,
    });
  } catch (error) {
    return handleEquipmentError(res, error);
  }
}

// ================= EQUIPMENT DETAILS =================

async function getEquipmentDetails(req, res) {
  try {
    const { id } = req.params;

    if (!isValidEquipmentId(id)) {
      return res.status(400).json({
        message: "Invalid equipment ID",
      });
    }

    const window = validateWindow(req.query);

    const equipment = await getEquipmentById(id, window);

    return res.status(200).json({
      status: "success",

      availability_window: window,

      equipment,
    });
  } catch (error) {
    return handleEquipmentError(res, error);
  }
}

// ================= ADD EQUIPMENT =================

async function addEquipment(req, res) {
  try {
    const data = validateEquipmentData(req.body);

    const equipment = await createEquipment(data);

    return res.status(201).json({
      status: "success",

      message: "Equipment created successfully",

      equipment,
    });
  } catch (error) {
    return handleEquipmentError(res, error);
  }
}

// ================= EDIT EQUIPMENT =================

async function editEquipment(req, res) {
  try {
    const { id } = req.params;

    if (!isValidEquipmentId(id)) {
      return res.status(400).json({
        message: "Invalid equipment ID",
      });
    }

    const changes = validateEquipmentData(req.body, true);

    const equipment = await updateEquipment(id, changes);

    return res.status(200).json({
      status: "success",

      message: "Equipment updated successfully",

      equipment,
    });
  } catch (error) {
    return handleEquipmentError(res, error);
  }
}

// ================= CHANGE EQUIPMENT STATUS =================

async function changeEquipmentStatus(req, res) {
  try {
    const { id } = req.params;

    if (!isValidEquipmentId(id)) {
      return res.status(400).json({
        message: "Invalid equipment ID",
      });
    }

    const body = req.body;

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof body.is_active !== "boolean" ||
      Object.keys(body).length !== 1
    ) {
      return res.status(400).json({
        message: "Provide only is_active as true or false",
      });
    }

    const equipment = await updateEquipmentStatus(id, body.is_active);

    return res.status(200).json({
      status: "success",

      message: body.is_active
        ? "Equipment activated successfully"
        : "Equipment deactivated successfully",

      equipment,
    });
  } catch (error) {
    return handleEquipmentError(res, error);
  }
}

// ================= EXPORT FUNCTIONS =================

module.exports = {
  listEquipment,
  getEquipmentDetails,
  addEquipment,
  editEquipment,
  changeEquipmentStatus,
};
