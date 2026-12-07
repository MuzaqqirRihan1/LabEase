const express = require("express");
const router = express.Router();

const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");

const maintenanceController = require("../controllers/maintenance.controller");
// ================= ADMIN AUTHORIZATION =================

router.use(authenticate);
router.use(authorize("admin"));

// ================= MAINTENANCE ROUTES =================

// Get all maintenance records
router.get("/", maintenanceController.getAllMaintenance);

// Get maintenance by ID
router.get("/:id", maintenanceController.getMaintenanceById);

// Schedule new maintenance
router.post("/", maintenanceController.createMaintenance);

// Update maintenance details
router.patch("/:id", maintenanceController.updateMaintenanceDetails);

// Update maintenance status
router.patch("/:id/status", maintenanceController.updateMaintenanceStatus);

module.exports = router;
