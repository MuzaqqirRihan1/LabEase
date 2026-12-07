const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/admin`;

// ================= RESPONSE HANDLER =================

async function handleResponse(response) {
  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Admin operation failed");

    error.status = response.status;
    error.reason = data.reason;

    throw error;
  }

  return data;
}

// ================= GET ALL BOOKINGS =================

export async function getAdminBookings(token, signal) {
  const response = await fetch(`${API_URL}/bookings`, {
    method: "GET",

    headers: {
      Authorization: `Bearer ${token}`,
    },

    signal,
  });

  const data = await handleResponse(response);

  if (!Array.isArray(data.bookings)) {
    throw new Error("Invalid bookings response");
  }

  return data.bookings;
}

// ================= GET BOOKING DETAILS =================

export async function getAdminBookingDetails(token, bookingId, signal) {
  const response = await fetch(
    `${API_URL}/bookings/${encodeURIComponent(bookingId)}`,
    {
      method: "GET",

      headers: {
        Authorization: `Bearer ${token}`,
      },

      signal,
    },
  );

  const data = await handleResponse(response);

  return data.booking;
}

// ================= APPROVE BOOKING =================

export async function approveBooking(token, bookingId) {
  const response = await fetch(
    `${API_URL}/bookings/${encodeURIComponent(bookingId)}/approve`,
    {
      method: "PATCH",

      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const data = await handleResponse(response);

  return data.booking;
}

// ================= REJECT BOOKING =================

export async function rejectBooking(token, bookingId) {
  const response = await fetch(
    `${API_URL}/bookings/${encodeURIComponent(bookingId)}/reject`,
    {
      method: "PATCH",

      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const data = await handleResponse(response);

  return data.booking;
}

// ================= LABORATORY MANAGEMENT =================

export async function getAdminLabs(token, signal) {
  const response = await fetch(`${API_URL}/labs`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await handleResponse(response);

  if (!Array.isArray(data.labs) || !data.summary) {
    throw new Error("Invalid laboratory response");
  }

  return data;
}

// ================= GET LAB DETAILS =================

export async function getAdminLabDetails(token, labId, signal) {
  const response = await fetch(`${API_URL}/labs/${encodeURIComponent(labId)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await handleResponse(response);

  return data.lab;
}

// ================= ADD LAB =================

export async function createLab(token, labData) {
  const response = await fetch(`${API_URL}/labs`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(labData),
  });

  const data = await handleResponse(response);

  return data.lab;
}

// ================= EDIT LAB =================

export async function updateLab(token, labId, labData) {
  const response = await fetch(`${API_URL}/labs/${encodeURIComponent(labId)}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(labData),
  });

  const data = await handleResponse(response);

  return data.lab;
}

// ================= ACTIVATE / DEACTIVATE =================

export async function updateLabStatus(token, labId, isActive) {
  const response = await fetch(
    `${API_URL}/labs/${encodeURIComponent(labId)}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        is_active: isActive,
      }),
    },
  );

  const data = await handleResponse(response);

  return data.lab;
}

// ================= EQUIPMENT MANAGEMENT =================

export async function getAdminEquipment(token, timeWindow, signal) {
  const url = new URL(`${API_URL}/equipment`);

  if (timeWindow) {
    url.searchParams.set("starts_at", timeWindow.starts_at);

    url.searchParams.set("ends_at", timeWindow.ends_at);
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await handleResponse(response);

  if (
    !Array.isArray(data.equipment) ||
    !data.summary ||
    !data.availability_window
  ) {
    throw new Error("Invalid equipment response");
  }

  return data;
}

// ================= GET EQUIPMENT DETAILS =================

export async function getAdminEquipmentDetails(token, equipmentId, signal) {
  const response = await fetch(
    `${API_URL}/equipment/${encodeURIComponent(equipmentId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal,
    },
  );

  const data = await handleResponse(response);

  return data.equipment;
}

// ================= ADD EQUIPMENT =================

export async function createAdminEquipment(token, equipmentData) {
  const response = await fetch(`${API_URL}/equipment`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(equipmentData),
  });

  const data = await handleResponse(response);

  return data.equipment;
}

// ================= EDIT EQUIPMENT =================

export async function updateAdminEquipment(token, equipmentId, equipmentData) {
  const response = await fetch(
    `${API_URL}/equipment/${encodeURIComponent(equipmentId)}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(equipmentData),
    },
  );

  const data = await handleResponse(response);

  return data.equipment;
}

// ================= ACTIVATE / DEACTIVATE =================

export async function updateAdminEquipmentStatus(token, equipmentId, isActive) {
  const response = await fetch(
    `${API_URL}/equipment/${encodeURIComponent(equipmentId)}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        is_active: isActive,
      }),
    },
  );

  const data = await handleResponse(response);

  return data.equipment;
}
