const pool = require("../db");

let transporter;

function getTransporter() {
  if (transporter) return transporter;
  if (
    !process.env.SMTP_HOST ||
    !process.env.SMTP_USER ||
    !process.env.SMTP_PASSWORD
  ) {
    return null;
  }

  const nodemailer = require("nodemailer");
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || "false") === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });
  return transporter;
}

async function sendEmail({ to, subject, text, html }) {
  const mailer = getTransporter();
  if (!mailer || !to) return { sent: false, reason: "smtp_not_configured" };

  await mailer.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
  return { sent: true };
}

async function notifyUser({
  userId,
  bookingId = null,
  title,
  message,
  type = "system",
  emailSubject,
  emailText,
  emailHtml,
}) {
  const inserted = await pool.query(
    `INSERT INTO notifications (user_id, booking_id, title, message, notification_type)
     VALUES ($1::bigint, $2::bigint, $3, $4, $5)
     RETURNING id, user_id, booking_id, title, message, notification_type, read_at, created_at`,
    [userId, bookingId, title, message, type],
  );

  const recipient = await pool.query(
    `SELECT email FROM users WHERE id = $1::bigint AND is_active = TRUE`,
    [userId],
  );

  let email = { sent: false, reason: "not_requested" };
  if (emailSubject && recipient.rows[0]?.email) {
    try {
      email = await sendEmail({
        to: recipient.rows[0].email,
        subject: emailSubject,
        text: emailText || message,
        html: emailHtml || `<p>${escapeHtml(message)}</p>`,
      });
    } catch (error) {
      console.error("LabEase email delivery failed:", error.message);
      email = { sent: false, reason: "delivery_failed" };
    }
  }

  return { notification: inserted.rows[0], email };
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

async function notifyBookingStatus(bookingId, status) {
  const result = await pool.query(
    `SELECT b.id, b.user_id, b.purpose, b.starts_at, b.ends_at,
            u.full_name, u.email,
            COALESCE(string_agg(r.name, ', ' ORDER BY r.name), 'Reserved resource') AS resources
     FROM bookings b
     JOIN users u ON u.id = b.user_id
     LEFT JOIN booking_items bi ON bi.booking_id = b.id
     LEFT JOIN resources r ON r.id = bi.resource_id
     WHERE b.id = $1::bigint
     GROUP BY b.id, u.full_name, u.email`,
    [bookingId],
  );
  const booking = result.rows[0];
  if (!booking) return;

  const approved = status === "approved";
  const title = approved ? "Booking approved" : "Booking rejected";
  const message = approved
    ? `Your booking #${booking.id} for ${booking.resources} has been approved.`
    : `Your booking #${booking.id} for ${booking.resources} has been rejected. Please review your booking history.`;
  const when = new Date(booking.starts_at).toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
  });
  const emailText = `${message}\nPurpose: ${booking.purpose}\nStart: ${when}`;
  const emailHtml = `<h2>${escapeHtml(title)}</h2><p>Hello ${escapeHtml(booking.full_name)},</p><p>${escapeHtml(message)}</p><p><strong>Purpose:</strong> ${escapeHtml(booking.purpose)}</p><p><strong>Start:</strong> ${escapeHtml(when)} (Dhaka time)</p><p>LabEase · East West University</p>`;

  await notifyUser({
    userId: booking.user_id,
    bookingId: booking.id,
    title,
    message,
    type: approved ? "booking_approved" : "booking_rejected",
    emailSubject: `LabEase: ${title}`,
    emailText,
    emailHtml,
  });
}

async function notifyBookingCancelled(booking) {
  await notifyUser({
    userId: booking.user_id,
    bookingId: booking.id,
    title: "Booking cancelled",
    message: `Your booking #${booking.id} has been cancelled and its time slot has been released.`,
    type: "booking_cancelled",
    emailSubject: "LabEase: Booking cancelled",
  });
}

async function listNotifications(userId, limit = 30) {
  const result = await pool.query(
    `SELECT id, booking_id, title, message, notification_type, read_at, created_at
     FROM notifications
     WHERE user_id = $1::bigint
     ORDER BY created_at DESC, id DESC
     LIMIT $2`,
    [userId, limit],
  );
  return result.rows;
}

async function markNotificationRead(userId, notificationId) {
  const result = await pool.query(
    `UPDATE notifications SET read_at = COALESCE(read_at, NOW())
     WHERE id = $1::bigint AND user_id = $2::bigint
     RETURNING id, read_at`,
    [notificationId, userId],
  );
  return result.rows[0] || null;
}

async function markAllNotificationsRead(userId) {
  const result = await pool.query(
    `UPDATE notifications SET read_at = NOW()
     WHERE user_id = $1::bigint AND read_at IS NULL`,
    [userId],
  );
  return result.rowCount;
}

module.exports = {
  notifyUser,
  notifyBookingStatus,
  notifyBookingCancelled,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
