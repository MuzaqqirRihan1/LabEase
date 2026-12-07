const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/calendar`;
export async function getCalendarEvents(token, start, end, signal) {
  const url = new URL(API_URL);
  url.searchParams.set("start", start);
  url.searchParams.set("end", end);
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Unable to load calendar");
  return data.events || [];
}
