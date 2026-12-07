import { useEffect, useState } from "react";
import AdminLayout from "../../layouts/AdminLayout";
import useAuth from "../../hooks/useAuth";
import {
  getAdminRules,
  updateAdminRules,
} from "../../services/adminExtras.service";

export default function AdminBookingRules() {
  const { token } = useAuth();
  const [form, setForm] = useState({
    max_booking_minutes: 180,
    advance_booking_days: 14,
    no_show_grace_minutes: 15,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    getAdminRules(token, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted)
          setForm({
            max_booking_minutes: Number(data.rules.max_booking_minutes),
            advance_booking_days: Number(data.rules.advance_booking_days),
            no_show_grace_minutes: Number(data.rules.no_show_grace_minutes),
          });
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);
  function set(key, value) {
    setForm((current) => ({ ...current, [key]: Number(value) }));
  }
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const data = await updateAdminRules(token, form);
      setForm({
        max_booking_minutes: Number(data.rules.max_booking_minutes),
        advance_booking_days: Number(data.rules.advance_booking_days),
        no_show_grace_minutes: Number(data.rules.no_show_grace_minutes),
      });
      setNotice("Booking rules saved successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <AdminLayout pageTitle="Booking rules">
      <div className="mx-auto max-w-3xl space-y-5">
        <div>
          <h2 className="text-2xl font-bold">Booking rules</h2>
          <p className="mt-2 text-sm text-[#647876]">
            Set university-wide booking limits and the automatic no-show grace
            period.
          </p>
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="rounded-lg bg-[#e2f2eb] p-3 text-sm text-[#21694f]"
          >
            {notice}
          </p>
        )}
        <form
          onSubmit={save}
          className="space-y-5 rounded-xl border border-[#dce5e2] bg-white p-6"
        >
          {loading ? (
            <p className="text-sm text-[#647876]">Loading current rules...</p>
          ) : (
            <>
              <label className="block">
                <span className="text-sm font-semibold">
                  Maximum booking duration (minutes)
                </span>
                <p className="mt-1 text-xs text-[#647876]">
                  Maximum length of one reservation. Allowed: 15–1440 minutes.
                </p>
                <input
                  type="number"
                  min="15"
                  max="1440"
                  step="1"
                  required
                  value={form.max_booking_minutes}
                  onChange={(e) => set("max_booking_minutes", e.target.value)}
                  className="mt-3 h-11 w-full rounded-lg border border-[#dce5e2] px-3"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold">
                  Advance booking limit (days)
                </span>
                <p className="mt-1 text-xs text-[#647876]">
                  How far ahead users may reserve resources. Allowed: 1–365
                  days.
                </p>
                <input
                  type="number"
                  min="1"
                  max="365"
                  step="1"
                  required
                  value={form.advance_booking_days}
                  onChange={(e) => set("advance_booking_days", e.target.value)}
                  className="mt-3 h-11 w-full rounded-lg border border-[#dce5e2] px-3"
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold">
                  No-show grace period (minutes)
                </span>
                <p className="mt-1 text-xs text-[#647876]">
                  The slot is released when check-in has not been recorded after
                  this many minutes from the booking start. Allowed: 0–120
                  minutes.
                </p>
                <input
                  type="number"
                  min="0"
                  max="120"
                  step="1"
                  required
                  value={form.no_show_grace_minutes}
                  onChange={(e) => set("no_show_grace_minutes", e.target.value)}
                  className="mt-3 h-11 w-full rounded-lg border border-[#dce5e2] px-3"
                />
              </label>
              <div className="flex justify-end border-t border-[#edf1ef] pt-5">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#0b766e] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save booking rules"}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </AdminLayout>
  );
}
