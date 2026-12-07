const maintenanceService = require("../services/maintenance.service");

const { MaintenanceError } = maintenanceService;

// ================= HANDLE ERRORS =================

function handleError(res, error, message) {
  if (error instanceof MaintenanceError) {
    return res.status(error.status).json({
      message: error.message,
      ...(error.reason && { reason: error.reason }),
    });
  }

  console.error(message, error.code || error.message);

  return res.status(500).json({
    message,
  });
}

// ================= GET ALL MAINTENANCE =================

async function getAllMaintenance(req, res) {
  try {
    const maintenance = await maintenanceService.getAllMaintenance({
      status: req.query.status,
      resourceId: req.query.resource_id,
      search: req.query.search,
    });

    return res.status(200).json({
      status: "success",
      count: maintenance.length,
      maintenance,
    });
  } catch (error) {
    return handleError(res, error, "Failed to retrieve maintenance records");
  }
}

// ================= GET MAINTENANCE BY ID =================

async function getMaintenanceById(req, res) {
  try {
    const maintenance = await maintenanceService.getMaintenanceById(
      req.params.id,
    );

    if (!maintenance) {
      return res.status(404).json({
        message: "Maintenance record not found",
        reason: "maintenance_not_found",
      });
    }

    return res.status(200).json({
      status: "success",
      maintenance,
    });
  } catch (error) {
    return handleError(res, error, "Failed to retrieve maintenance record");
  }
}

// ================= CREATE MAINTENANCE =================

async function createMaintenance(req, res) {
  try {
    const { resource_id, reason, starts_at, ends_at } = req.body;

    const maintenance = await maintenanceService.createMaintenance({
      resourceId: resource_id,
      reason,
      startsAt: starts_at,
      endsAt: ends_at,
      createdBy: req.user.id,
    });

    return res.status(201).json({
      status: "success",
      message: "Maintenance scheduled successfully",
      maintenance,
    });
  } catch (error) {
    return handleError(res, error, "Failed to schedule maintenance");
  }
}

// ================= UPDATE MAINTENANCE DETAILS =================

async function updateMaintenanceDetails(req, res) {
  try {
    const { reason, starts_at, ends_at } = req.body;

    const maintenance = await maintenanceService.updateMaintenanceDetails(
      req.params.id,
      {
        reason,
        startsAt: starts_at,
        endsAt: ends_at,
      },
    );

    return res.status(200).json({
      status: "success",
      message: "Maintenance updated successfully",
      maintenance,
    });
  } catch (error) {
    return handleError(res, error, "Failed to update maintenance");
  }
}

// ================= UPDATE MAINTENANCE STATUS =================

async function updateMaintenanceStatus(req, res) {
  try {
    const { status } = req.body;

    const maintenance = await maintenanceService.updateMaintenanceStatus(
      req.params.id,
      status,
    );

    return res.status(200).json({
      status: "success",
      message: "Maintenance status updated successfully",
      maintenance,
    });
  } catch (error) {
    return handleError(res, error, "Failed to update maintenance status");
  }
}

// ================= EXPORT CONTROLLERS =================

module.exports = {
  getAllMaintenance,
  getMaintenanceById,
  createMaintenance,
  updateMaintenanceDetails,
  updateMaintenanceStatus,
};
