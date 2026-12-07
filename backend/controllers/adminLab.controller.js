const {
  getLabs,
  getLabById,
  createLab,
  updateLab,
  updateLabStatus,
} = require("../services/adminLab.service");

const { BookingError } = require("../services/booking.service");

// ================= VALIDATE ID =================

function isValidLabId(id) {
  return (
    typeof id === "string" &&
    /^[1-9]\d{0,18}$/.test(id) &&
    BigInt(id) <= 9223372036854775807n
  );
}

// ================= HANDLE ERRORS =================

function handleLabError(res, error) {
  if (error instanceof BookingError) {
    return res.status(error.status).json({
      message: error.message,
      reason: error.reason,
    });
  }

  if (error.code === "23505") {
    return res.status(409).json({
      message: "A conflicting laboratory record already exists",
      reason: "duplicate_resource",
    });
  }

  if (
    error.code === "23514" ||
    error.code === "22001" ||
    error.code === "22003"
  ) {
    return res.status(400).json({
      message: "Laboratory information violates a database constraint",
      reason: "invalid_lab_data",
    });
  }

  if (error.code === "40001" || error.code === "40P01") {
    return res.status(409).json({
      message:
        "Another operation affected this laboratory. Please refresh and try again.",
      reason: "concurrent_update",
    });
  }

  console.error("Admin laboratory operation failed:", error);

  return res.status(500).json({
    message: "Laboratory operation failed",
  });
}

// ================= VALIDATE LAB DATA =================

function validateLabData(body, partial = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new BookingError(400, "Invalid request body");
  }

  const allowedFields = ["name", "description", "location", "capacity"];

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

  // Laboratory name

  if (!partial || body.name !== undefined) {
    if (
      typeof body.name !== "string" ||
      body.name.trim().length === 0 ||
      body.name.trim().length > 150
    ) {
      throw new BookingError(
        400,
        "Laboratory name must contain 1–150 characters",
      );
    }

    changes.name = body.name.trim();
  }

  // Laboratory location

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

  // Laboratory capacity

  if (!partial || body.capacity !== undefined) {
    if (
      !Number.isInteger(body.capacity) ||
      body.capacity <= 0 ||
      body.capacity > 2147483647
    ) {
      throw new BookingError(400, "Capacity must be a positive integer");
    }

    changes.capacity = body.capacity;
  }

  // Laboratory description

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
    throw new BookingError(400, "No laboratory changes provided");
  }

  return changes;
}

// ================= LIST LABORATORIES =================

async function listLabs(req, res) {
  try {
    const labs = await getLabs();

    const summary = {
      total_labs: labs.length,

      bookable_labs: labs.filter((lab) => lab.status === "bookable").length,

      under_maintenance: labs.filter((lab) => lab.under_maintenance).length,

      inactive_labs: labs.filter((lab) => !lab.is_active).length,

      total_seats: labs.reduce(
        (total, lab) => total + Number(lab.capacity || 0),
        0,
      ),
    };

    return res.status(200).json({
      status: "success",
      count: labs.length,
      summary,
      labs,
    });
  } catch (error) {
    return handleLabError(res, error);
  }
}

// ================= LABORATORY DETAILS =================

async function getLabDetails(req, res) {
  try {
    const { id } = req.params;

    if (!isValidLabId(id)) {
      return res.status(400).json({
        message: "Invalid laboratory ID",
      });
    }

    const lab = await getLabById(id);

    return res.status(200).json({
      status: "success",
      lab,
    });
  } catch (error) {
    return handleLabError(res, error);
  }
}

// ================= ADD LABORATORY =================

async function addLab(req, res) {
  try {
    const data = validateLabData(req.body);

    const lab = await createLab(data);

    return res.status(201).json({
      status: "success",
      message: "Laboratory created successfully",
      lab,
    });
  } catch (error) {
    return handleLabError(res, error);
  }
}

// ================= EDIT LABORATORY =================

async function editLab(req, res) {
  try {
    const { id } = req.params;

    if (!isValidLabId(id)) {
      return res.status(400).json({
        message: "Invalid laboratory ID",
      });
    }

    const changes = validateLabData(req.body, true);

    const lab = await updateLab(id, changes);

    return res.status(200).json({
      status: "success",
      message: "Laboratory updated successfully",
      lab,
    });
  } catch (error) {
    return handleLabError(res, error);
  }
}

// ================= CHANGE LABORATORY STATUS =================

async function changeLabStatus(req, res) {
  try {
    const { id } = req.params;

    if (!isValidLabId(id)) {
      return res.status(400).json({
        message: "Invalid laboratory ID",
      });
    }

    const { is_active } = req.body || {};

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        message: "is_active must be true or false",
      });
    }

    const lab = await updateLabStatus(id, is_active);

    return res.status(200).json({
      status: "success",

      message: is_active
        ? "Laboratory activated successfully"
        : "Laboratory deactivated successfully",

      lab,
    });
  } catch (error) {
    return handleLabError(res, error);
  }
}

// ================= EXPORT FUNCTIONS =================

module.exports = {
  listLabs,
  getLabDetails,
  addLab,
  editLab,
  changeLabStatus,
};
