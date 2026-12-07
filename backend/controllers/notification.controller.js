const notifications = require("../services/notification.service");

function validId(value) {
  return (
    typeof value === "string" &&
    /^[1-9]\d{0,18}$/.test(value) &&
    BigInt(value) <= 9223372036854775807n
  );
}

async function list(req, res) {
  try {
    const items = await notifications.listNotifications(req.user.id);
    return res.json({
      status: "success",
      notifications: items,
      unread_count: items.filter((item) => !item.read_at).length,
    });
  } catch (error) {
    console.error("List notifications failed:", error.message);
    return res
      .status(500)
      .json({ message: "Unable to retrieve notifications" });
  }
}

async function markRead(req, res) {
  try {
    if (!validId(req.params.id))
      return res.status(400).json({ message: "Invalid notification ID" });
    const item = await notifications.markNotificationRead(
      req.user.id,
      req.params.id,
    );
    if (!item)
      return res.status(404).json({ message: "Notification not found" });
    return res.json({ status: "success", notification: item });
  } catch (error) {
    console.error("Mark notification read failed:", error.message);
    return res.status(500).json({ message: "Unable to update notification" });
  }
}

async function markAllRead(req, res) {
  try {
    const updated = await notifications.markAllNotificationsRead(req.user.id);
    return res.json({ status: "success", updated });
  } catch (error) {
    console.error("Mark all notifications read failed:", error.message);
    return res.status(500).json({ message: "Unable to update notifications" });
  }
}

module.exports = { list, markRead, markAllRead };
