const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/resources`;

// ================= HANDLE API RESPONSE =================

async function handleResponse(response) {
  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Resource request failed");

    error.status = response.status;
    error.reason = data.reason;

    throw error;
  }

  return data;
}

// ================= GET RESOURCES =================

export async function getResources(token, type, signal) {
  const url = new URL(API_URL);

  if (type) {
    url.searchParams.set("type", type);
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await handleResponse(response);

  if (!Array.isArray(data.resources)) {
    throw new Error("Invalid resources response");
  }

  return data.resources;
}

// ================= CHECK RESOURCE AVAILABILITY =================

export async function getResourceAvailability(
  token,
  resourceId,
  startsAt,
  endsAt,
  signal,
) {
  const url = new URL(
    `${API_URL}/${encodeURIComponent(resourceId)}/availability`,
  );

  url.searchParams.set("starts_at", startsAt);
  url.searchParams.set("ends_at", endsAt);

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await handleResponse(response);

  if (typeof data.available !== "boolean") {
    throw new Error("Invalid resource availability response");
  }

  return data;
}
