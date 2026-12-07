const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/admin`;
async function parse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Admin request failed");
  return data;
}
const auth = (token, extra = {}) => ({
  Authorization: `Bearer ${token}`,
  ...extra,
});

export async function getAnalytics(token, from, to, signal) {
  const url = new URL(`${API_URL}/analytics`);
  if (from) url.searchParams.set("from", from);
  if (to) url.searchParams.set("to", to);
  return parse(await fetch(url, { headers: auth(token), signal }));
}
export async function getUsers(token, search = "", signal) {
  const url = new URL(`${API_URL}/users`);
  if (search.trim()) url.searchParams.set("search", search.trim());
  return parse(await fetch(url, { headers: auth(token), signal }));
}
export async function updateUserRole(token, id, role) {
  return parse(
    await fetch(`${API_URL}/users/${encodeURIComponent(id)}/role`, {
      method: "PATCH",
      headers: auth(token, { "Content-Type": "application/json" }),
      body: JSON.stringify({ role }),
    }),
  );
}
export async function updateUserStatus(token, id, is_active) {
  return parse(
    await fetch(`${API_URL}/users/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      headers: auth(token, { "Content-Type": "application/json" }),
      body: JSON.stringify({ is_active }),
    }),
  );
}
export async function getAdminRules(token, signal) {
  return parse(
    await fetch(`${API_URL}/rules`, { headers: auth(token), signal }),
  );
}
export async function updateAdminRules(token, rules) {
  return parse(
    await fetch(`${API_URL}/rules`, {
      method: "PATCH",
      headers: auth(token, { "Content-Type": "application/json" }),
      body: JSON.stringify(rules),
    }),
  );
}
