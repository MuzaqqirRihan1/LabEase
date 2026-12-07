import { useEffect, useState } from "react";
import QRCode from "qrcode";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/bookings`;

async function requestQr(token, bookingId) {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(bookingId)}/qr`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.message || "Unable to generate QR code");
  return data.qr;
}

export default function BookingQrCode({ booking, token }) {
  const [image, setImage] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!booking || booking.status !== "approved" || !token) return undefined;
    let active = true;
    async function generate() {
      setLoading(true);
      setError("");
      setImage("");
      try {
        const qr = await requestQr(token, booking.id);
        const value = JSON.stringify({
          type: "LABEASE_CHECKIN",
          bookingId: String(qr.booking_id),
          token: qr.token,
        });
        const dataUrl = await QRCode.toDataURL(value, {
          width: 280,
          margin: 2,
          errorCorrectionLevel: "H",
        });
        if (active) {
          setImage(dataUrl);
          setExpiresAt(qr.expires_at);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    generate();
    return () => {
      active = false;
    };
  }, [booking?.id, booking?.status, token, refreshKey]);

  if (booking?.status !== "approved") return null;
  return (
    <section className="mt-6 rounded-xl border border-[#b9ddd0] bg-[#f3faf6] p-5">
      <h4 className="text-base font-semibold text-[#142b2d]">
        QR code check-in
      </h4>
      <p className="mt-1 text-sm text-[#526e70]">
        Show this QR code to the lab administrator when you arrive.
      </p>
      <div className="mt-4 flex flex-col items-center gap-3">
        {loading && (
          <p className="text-sm text-[#647876]">Generating QR code...</p>
        )}
        {error && (
          <p
            role="alert"
            className="w-full rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {image && (
          <>
            <div className="rounded-xl border border-[#dce5e2] bg-white p-3">
              <img
                src={image}
                alt={`QR code for booking ${booking.id}`}
                className="h-56 w-56"
              />
            </div>
            <p className="text-xs text-[#647876]">
              Valid until {new Date(expiresAt).toLocaleString()}
            </p>
            <a
              href={image}
              download={`labease-booking-${booking.id}-qr.png`}
              className="rounded-lg bg-[#0b766e] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Download QR code
            </a>
          </>
        )}
        <button
          type="button"
          onClick={() => setRefreshKey((value) => value + 1)}
          disabled={loading}
          className="rounded-lg border border-[#0b766e] px-4 py-2 text-sm font-semibold text-[#0b766e] disabled:opacity-50"
        >
          Refresh QR code
        </button>
      </div>
    </section>
  );
}
