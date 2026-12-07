require("dotenv").config();

const express = require("express");
const cors = require("cors");

const pool = require("./db");

// ================= ROUTE IMPORTS =================

const authRoutes = require("./routes/auth.routes");
const resourceRoutes = require("./routes/resource.routes");
const bookingRoutes = require("./routes/booking.routes");
const adminRoutes = require("./routes/admin.routes");
const maintenanceRoutes = require("./routes/maintenance.routes");
const notificationRoutes = require("./routes/notification.routes");
const calendarRoutes = require("./routes/calendar.routes");
const { startScheduler } = require("./services/scheduler");
const aiRoutes = require("./routes/ai.routes");

// ================= INITIALIZE APP =================

const app = express();
const PORT = process.env.PORT || 5000;

// ================= MIDDLEWARE =================

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((value) => value.trim());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

// ================= API ROUTES =================

app.use("/api/auth", authRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/calendar", calendarRoutes);
// AI ASSISTANT
app.use("/api/ai", aiRoutes);

// Specific admin maintenance route first
app.use("/api/admin/maintenance", maintenanceRoutes);

// General admin routes
app.use("/api/admin", adminRoutes);

// ================= HOME ROUTE =================

app.get("/", (req, res) => {
  res.json({
    message: "LabEase Backend is running!",
    status: "success",
  });
});

// ================= DATABASE TEST =================

app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS time");

    res.json({
      status: "success",
      message: "PostgreSQL connected successfully!",
      time: result.rows[0].time,
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      status: "error",
      message: "Database connection failed",
    });
  }
});

// ================= START SERVER =================

app.listen(PORT, () => {
  console.log(`LabEase server running on http://localhost:${PORT}`);
  startScheduler();
});
