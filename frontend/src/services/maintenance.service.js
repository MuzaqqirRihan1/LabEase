const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/admin`;

// ================= RESPONSE HANDLER =================

async function handleResponse(response) {
  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Maintenance operation failed");

    error.status = response.status;
    error.reason = data.reason;

    throw error;
  }

  return data;
}

// ================= GET ALL MAINTENANCE =================

export async function getAdminMaintenance(token, filters = {}, signal) {
  const url = new URL(`${API_URL}/maintenance`);

  if (filters.status) {
    url.searchParams.set("status", filters.status);
  }

  if (filters.resource_id) {
    url.searchParams.set("resource_id", filters.resource_id);
  }

  if (filters.search?.trim()) {
    url.searchParams.set("search", filters.search.trim());
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await handleResponse(response);

  if (!Array.isArray(data.maintenance)) {
    throw new Error("Invalid maintenance response");
  }

  return data.maintenance;
}

// ================= GET MAINTENANCE DETAILS =================

export async function getAdminMaintenanceDetails(token, maintenanceId, signal) {
  const response = await fetch(
    `${API_URL}/maintenance/${encodeURIComponent(maintenanceId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal,
    },
  );

  const data = await handleResponse(response);

  return data.maintenance;
}

// ================= CREATE MAINTENANCE =================

export async function createAdminMaintenance(token, maintenanceData) {
  const response = await fetch(`${API_URL}/maintenance`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(maintenanceData),
  });

  const data = await handleResponse(response);

  return data.maintenance;
}

// ================= UPDATE MAINTENANCE DETAILS =================

export async function updateAdminMaintenance(
  token,
  maintenanceId,
  maintenanceData,
) {
  const response = await fetch(
    `${API_URL}/maintenance/${encodeURIComponent(maintenanceId)}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(maintenanceData),
    },
  );

  const data = await handleResponse(response);

  return data.maintenance;
}

// ================= UPDATE MAINTENANCE STATUS =================

export async function updateAdminMaintenanceStatus(
  token,
  maintenanceId,
  status,
) {
  const response = await fetch(
    `${API_URL}/maintenance/${encodeURIComponent(maintenanceId)}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status }),
    },
  );

  const data = await handleResponse(response);

  return data.maintenance;
}
