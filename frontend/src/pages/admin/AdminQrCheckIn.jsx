import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import AdminLayout from "../../layouts/AdminLayout";
import useAuth from "../../hooks/useAuth";

export default function AdminQrCheckIn() {
  const { token } = useAuth();
  const scannerRef = useRef(null);
  const processingRef = useRef(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    if (booking) return undefined;
    const scanner = new Html5QrcodeScanner(
      "labease-qr-reader",
      {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        rememberLastUsedCamera: true,
      },
      false,
    );
    scannerRef.current = scanner;
    async function onScan(text) {
      if (processingRef.current) return;
      processingRef.current = true;
      setError("");
      setMessage("QR detected. Verifying booking...");
      try {
        const payload = JSON.parse(text);
        if (
          payload?.type !== "LABEASE_CHECKIN" ||
          !payload.bookingId ||
          !payload.token
        )
          throw new Error("This is not a LabEase booking QR code.");
        const response = await fetch(
          `${import.meta.env.VITE_API_URL || "http://localhost:5000/api"}/admin/check-in`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              booking_id: payload.bookingId,
              token: payload.token,
            }),
          },
        );
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.message || "QR verification failed");
        setBooking(data.booking);
        setMessage(data.message || "Check-in completed successfully.");
        await scanner.clear();
      } catch (err) {
        setError(err.message || "Unable to scan QR code");
        setMessage("");
        processingRef.current = false;
      }
    }
    scanner.render(onScan, () => {});
    return () => {
      scanner.clear().catch(() => {});
      scannerRef.current = null;
    };
  }, [token, booking]);

  function scanAnother() {
    setBooking(null);
    setMessage("");
    setError("");
    processingRef.current = false;
  }
  return (
    <AdminLayout pageTitle="QR Check-in">
      <div className="mx-auto max-w-3xl space-y-5">
        <section className="rounded-xl border border-[#dce5e2] bg-white p-6">
          <h2 className="text-2xl font-bold">Booking QR check-in</h2>
          <p className="mt-2 text-sm text-[#647876]">
            Scan a student's or teacher's approved booking QR code to record
            their arrival.
          </p>
          {!booking && (
            <div className="mt-6">
              <div
                id="labease-qr-reader"
                className="overflow-hidden rounded-xl"
              />
            </div>
          )}
          {message && (
            <div
              role="status"
              className="mt-5 rounded-lg bg-[#e2f2eb] p-4 text-sm font-medium text-[#21694f]"
            >
              {message}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}
          {booking && (
            <div className="mt-5 rounded-xl border border-[#b9ddd0] bg-[#f3faf6] p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#647876]">
                Check-in confirmed
              </p>
              <h3 className="mt-2 text-xl font-bold">Booking #{booking.id}</h3>
              <p className="mt-2 text-sm">
                Status:{" "}
                <strong className="capitalize">
                  {booking.status.replaceAll("_", " ")}
                </strong>
              </p>

              {booking.checked_in_at && (
                <p className="mt-3 text-sm text-[#526e70]">
                  Actual arrival time:{" "}
                  <strong>
                    {new Date(booking.checked_in_at).toLocaleString("en-GB", {
                      timeZone: "Asia/Dhaka",
                    })}
                  </strong>
                </p>
              )}

              <button
                type="button"
                onClick={scanAnother}
                className="mt-5 rounded-lg bg-[#0b766e] px-5 py-3 text-sm font-semibold text-white"
              >
                Scan another booking
              </button>
            </div>
          )}
        </section>
        <section className="rounded-xl bg-[#eaf3ef] p-5 text-sm leading-relaxed text-[#526e70]">
          <strong className="text-[#142b2d]">Check-in rules</strong>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Only approved bookings can be checked in.</li>
            <li>Check-in opens 15 minutes before the booking start.</li>
            <li>
              Check-in closes at the configured no-show grace period after the
              start.
            </li>
            <li>Each booking can be checked in only once.</li>
          </ul>
        </section>
      </div>
    </AdminLayout>
  );
}
