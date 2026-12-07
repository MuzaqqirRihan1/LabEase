const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const controller = require("../controllers/notification.controller");

const router = express.Router();
router.use(authenticate);
router.get("/", controller.list);
router.patch("/read-all", controller.markAllRead);
router.patch("/:id/read", controller.markRead);
module.exports = router;
