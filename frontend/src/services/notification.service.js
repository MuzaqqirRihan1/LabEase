const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/notifications`;

async function parse(response) {
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.message || "Notification request failed");
  return data;
}

export async function getNotifications(token, signal) {
  return parse(
    await fetch(API_URL, {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    }),
  );
}
export async function markNotificationRead(token, id) {
  return parse(
    await fetch(`${API_URL}/${encodeURIComponent(id)}/read`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }),
  );
}
export async function markAllNotificationsRead(token) {
  return parse(
    await fetch(`${API_URL}/read-all`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }),
  );
}
