const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { authorize } = require("../middleware/role.middleware");
const {
  listBookings,
  getBookingDetails,
  approveBookingRequest,
  rejectBookingRequest,
} = require("../controllers/admin.controller");
const {
  listLabs,
  getLabDetails,
  addLab,
  editLab,
  changeLabStatus,
} = require("../controllers/adminLab.controller");
const {
  listEquipment,
  getEquipmentDetails,
  addEquipment,
  editEquipment,
  changeEquipmentStatus,
} = require("../controllers/adminEquipment.controller");
const { scanQr } = require("../controllers/qrCheckIn.controller");
const { getAnalytics } = require("../controllers/analytics.controller");
const users = require("../controllers/adminUsers.controller");
const rules = require("../controllers/adminRules.controller");

const router = express.Router();
router.use(authenticate, authorize("admin"));

router.get("/bookings", listBookings);
router.get("/bookings/:id", getBookingDetails);
router.patch("/bookings/:id/approve", approveBookingRequest);
router.patch("/bookings/:id/reject", rejectBookingRequest);
router.post("/check-in", scanQr);

router.get("/labs", listLabs);
router.get("/labs/:id", getLabDetails);
router.post("/labs", addLab);
router.patch("/labs/:id", editLab);
router.patch("/labs/:id/status", changeLabStatus);

router.get("/equipment", listEquipment);
router.get("/equipment/:id", getEquipmentDetails);
router.post("/equipment", addEquipment);
router.patch("/equipment/:id", editEquipment);
router.patch("/equipment/:id/status", changeEquipmentStatus);

router.get("/analytics", getAnalytics);
router.get("/users", users.listUsers);
router.patch("/users/:id/role", users.updateUserRole);
router.patch("/users/:id/status", users.updateUserStatus);
router.get("/rules", rules.getRules);
router.patch("/rules", rules.updateRules);

module.exports = router;
