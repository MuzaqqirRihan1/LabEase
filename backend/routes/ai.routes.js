const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { chatWithLabEaseAI } = require("../controllers/ai.controller");

const router = express.Router();

// All LabEase AI requests require a valid student, teacher, or admin session.
router.post("/chat", authenticate, chatWithLabEaseAI);

module.exports = router;
