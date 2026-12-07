import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import useAuth from "../hooks/useAuth";
import StudentLayout from "../layouts/StudentLayout";
import Icon from "../components/Icon";
import { getMyBookings } from "../services/booking.service";
import { getResources } from "../services/resource.service";

const card = "rounded-xl border border-[#dce5e2] bg-white";
function dateTime(value) {
  return new Date(value).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
  });
}
function Status({ value }) {
  const style =
    value === "approved"
      ? "bg-[#e2f2eb] text-[#21694f]"
      : value === "pending"
        ? "bg-[#fcf2dc] text-[#946817]"
        : "bg-slate-100 text-slate-600";
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${style}`}
    >
      {value.replaceAll("_", " ")}
    </span>
  );
}

export default function StudentDashboard() {
  const { user, token, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [labs, setLabs] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (authLoading || !token) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    Promise.all([
      getMyBookings(token, controller.signal),
      getResources(token, "lab", controller.signal),
      getResources(token, "equipment", controller.signal),
    ])
      .then(([b, l, e]) => {
        if (!controller.signal.aborted) {
          setBookings(b);
          setLabs(l);
          setEquipment(e);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, authLoading, reload]);
  const now = Date.now();
  const upcoming = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            new Date(b.ends_at).getTime() >= now &&
            !["cancelled", "rejected", "no_show"].includes(b.status),
        )
        .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at)),
    [bookings],
  );
  const completed = bookings.filter((b) =>
    ["completed", "checked_in"].includes(b.status),
  ).length;
  const firstName = user?.full_name?.trim().split(/\s+/)[0] || "Student";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const stats = [
    { label: "Upcoming bookings", value: upcoming.length, icon: "calendar" },
    {
      label: "Pending requests",
      value: bookings.filter((b) => b.status === "pending").length,
      icon: "clock",
    },
    { label: "Available labs", value: labs.length, icon: "building" },
    { label: "Available equipment", value: equipment.length, icon: "monitor" },
  ];
  return (
    <StudentLayout pageTitle="Dashboard">
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-medium text-[#0b766e]">
              {new Date().toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            <h2 className="mt-2 text-3xl font-bold">
              {greeting}, {firstName}
            </h2>
            <p className="mt-2 text-sm text-[#647876]">
              Your live booking overview and university resources.
            </p>
          </div>
          <Link
            to="/student/bookings/new"
            className="rounded-lg bg-[#0b766e] px-5 py-3 text-sm font-semibold text-white"
          >
            + New booking
          </Link>
        </section>
        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((item) => (
            <article key={item.label} className={`${card} p-5`}>
              <div className="flex items-center justify-between">
                <p className="text-sm text-[#647876]">{item.label}</p>
                <span className="rounded-lg bg-[#eaf3ef] p-2 text-[#0b766e]">
                  <Icon name={item.icon} />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold">
                {loading ? "—" : item.value}
              </p>
            </article>
          ))}
        </section>
        <section className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
          <article className={`${card} overflow-hidden`}>
            <div className="flex items-center justify-between gap-3 border-b border-[#edf1ef] p-5">
              <div>
                <h3 className="text-lg font-semibold">Upcoming bookings</h3>
                <p className="mt-1 text-xs text-[#647876]">
                  Your next approved and pending reservations
                </p>
              </div>
              <Link
                to="/student/bookings"
                className="text-xs font-semibold text-[#0b766e]"
              >
                View all →
              </Link>
            </div>
            {loading ? (
              <p className="p-8 text-sm text-[#647876]">
                Loading your bookings...
              </p>
            ) : upcoming.length === 0 ? (
              <div className="p-8 text-center">
                <Icon name="calendar" size={30} />
                <p className="mt-3 text-sm font-semibold">
                  No upcoming bookings
                </p>
                <p className="mt-1 text-xs text-[#647876]">
                  Create a booking to reserve a lab or equipment.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#edf1ef]">
                {upcoming.slice(0, 5).map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-5"
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        {(b.items || [])
                          .map((i) => i.resource_name)
                          .join(", ") || `Booking #${b.id}`}
                      </p>
                      <p className="mt-1 text-xs text-[#647876]">
                        {dateTime(b.starts_at)} · Booking #{b.id}
                      </p>
                      <p className="mt-1 text-xs text-[#647876]">{b.purpose}</p>
                    </div>
                    <Status value={b.status} />
                  </div>
                ))}
              </div>
            )}
          </article>
          <article className={`${card} p-5`}>
            <h3 className="text-lg font-semibold">Quick actions</h3>
            <div className="mt-4 space-y-3">
              {[
                ["Browse laboratories", "/student/labs", "building"],
                ["Find equipment", "/student/equipment", "monitor"],
                ["Weekly calendar", "/student/calendar", "calendar-days"],
                ["Booking history", "/student/history", "clock"],
              ].map(([label, path, icon]) => (
                <button
                  key={path}
                  onClick={() => navigate(path)}
                  className="flex w-full items-center gap-3 rounded-lg bg-[#f4f7f6] p-4 text-left text-sm font-medium hover:bg-[#eaf3ef]"
                >
                  <Icon name={icon} size={18} />
                  {label}
                  <span className="ml-auto">→</span>
                </button>
              ))}
            </div>
            <div className="mt-5 border-t border-[#edf1ef] pt-4">
              <p className="text-xs text-[#647876]">
                Completed or checked-in bookings
              </p>
              <p className="mt-1 text-2xl font-bold">{completed}</p>
            </div>
          </article>
        </section>
      </div>
    </StudentLayout>
  );
}
