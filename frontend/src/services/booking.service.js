const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/bookings`;

// ================= HANDLE API RESPONSE =================

async function handleResponse(response) {
  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Booking request failed");

    error.status = response.status;
    error.reason = data.reason;
    error.suggestions = Array.isArray(data.suggestions) ? data.suggestions : [];

    throw error;
  }

  return data;
}

// ================= GET BOOKING RULES =================

export async function getBookingRules(token, signal) {
  const response = await fetch(`${API_URL}/rules`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await handleResponse(response);

  return data.rules;
}

// ================= CREATE BOOKING =================

export async function createBooking(token, bookingData) {
  const response = await fetch(API_URL, {
    method: "POST",

    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },

    body: JSON.stringify(bookingData),
  });

  return handleResponse(response);
}
// ================= GET PERSONAL BOOKINGS =================

export async function getMyBookings(token, signal) {
  const response = await fetch(`${API_URL}/my`, {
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

export async function getBookingDetails(token, bookingId, signal) {
  const response = await fetch(`${API_URL}/${encodeURIComponent(bookingId)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await handleResponse(response);

  return data.booking;
}
// ================= CANCEL BOOKING =================

export async function cancelBooking(token, bookingId) {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(bookingId)}/cancel`,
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

// ================= UPDATE TEACHER BOOKING =================

export async function updateTeacherBooking(token, bookingId, bookingData) {
  const response = await fetch(`${API_URL}/${encodeURIComponent(bookingId)}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(bookingData),
  });
  return handleResponse(response);
}
