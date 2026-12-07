const {
  sendUpcomingReminders,
  releaseNoShowBookings,
} = require("./automation.service");

let timer = null;
let running = false;

async function runAutomationCycle() {
  if (running) return;
  running = true;
  try {
    await sendUpcomingReminders();
    await releaseNoShowBookings();
  } catch (error) {
    console.error("LabEase automation cycle failed:", error.message);
  } finally {
    running = false;
  }
}

function startScheduler() {
  if (timer) return;
  runAutomationCycle();
  timer = setInterval(runAutomationCycle, 60 * 1000);
  if (typeof timer.unref === "function") timer.unref();
  console.log(
    "LabEase reminder and no-show scheduler started (60-second interval)",
  );
}

module.exports = { startScheduler, runAutomationCycle };
