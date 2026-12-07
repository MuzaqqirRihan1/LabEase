import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import AdminLayout from "../layouts/AdminLayout";
import StudentLayout from "../layouts/StudentLayout";
import TeacherLayout from "../layouts/TeacherLayout";
import useAuth from "../hooks/useAuth";
import Icon from "../components/Icon";
import { getCalendarEvents } from "../services/calendar.service";

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}
function mondayOf(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  const d = new Date(
    Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)),
  );
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d;
}
function addDays(date, count) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + count);
  return d;
}
function time(value) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
  });
}

export default function CalendarPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const weekEnd = useMemo(() => addDays(weekStart, 7), [weekStart]);
  const start = dayKey(weekStart);
  const end = dayKey(weekEnd);
  const Layout =
    user?.role === "admin"
      ? AdminLayout
      : user?.role === "teacher"
        ? TeacherLayout
        : StudentLayout;

  useEffect(() => {
    if (!token) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getCalendarEvents(token, start, end, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setEvents(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, start, end, reload]);

  const days = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index),
  );
  const weekLabel = `${weekStart.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${addDays(weekStart, 6).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;

  return (
    <Layout pageTitle="Weekly calendar">
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#142b2d]">
              Weekly booking calendar
            </h2>
            <p className="mt-2 text-sm text-[#647876]">
              Confirmed lab and equipment reservations · Dhaka time
            </p>
          </div>
          <button
            onClick={() =>
              navigate(
                user?.role === "teacher"
                  ? "/teacher/bookings/new"
                  : user?.role === "student"
                    ? "/student/bookings/new"
                    : "/admin/bookings",
              )
            }
            className="rounded-lg bg-[#0b766e] px-4 py-2.5 text-sm font-semibold text-white"
          >
            {user?.role === "admin" ? "Manage bookings" : "New booking"}
          </button>
        </section>
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce5e2] bg-white p-4">
          <div className="flex items-center gap-2">
            <button
              aria-label="Previous week"
              onClick={() => setWeekStart((d) => addDays(d, -7))}
              className="rounded-lg border border-[#dce5e2] p-2"
            >
              <Icon name="chevron-left" />
            </button>
            <button
              aria-label="Next week"
              onClick={() => setWeekStart((d) => addDays(d, 7))}
              className="rounded-lg border border-[#dce5e2] p-2"
            >
              <Icon name="chevron-right" />
            </button>
            <strong className="ml-2 text-sm">{weekLabel}</strong>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setWeekStart(mondayOf(new Date()))}
              className="rounded-lg border border-[#dce5e2] px-3 py-2 text-xs font-semibold"
            >
              Today
            </button>
            <button
              onClick={() => setReload((v) => v + 1)}
              className="rounded-lg border border-[#dce5e2] px-3 py-2 text-xs font-semibold"
            >
              Refresh
            </button>
          </div>
        </section>
        {error && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}
        {loading ? (
          <div className="rounded-xl border border-[#dce5e2] bg-white p-12 text-center text-sm text-[#647876]">
            Loading weekly schedule...
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-7">
            {days.map((day) => {
              const key = dayKey(day);
              const daily = events.filter(
                (event) => dayKey(new Date(event.starts_at)) === key,
              );
              return (
                <article
                  key={key}
                  className="min-h-48 rounded-xl border border-[#dce5e2] bg-white p-3"
                >
                  <div className="border-b border-[#e6eeea] pb-3">
                    <p className="text-xs font-semibold uppercase text-[#647876]">
                      {day.toLocaleDateString("en-GB", { weekday: "short" })}
                    </p>
                    <p className="mt-1 text-xl font-bold">{day.getDate()}</p>
                  </div>
                  <div className="mt-3 space-y-2">
                    {daily.length === 0 ? (
                      <p className="py-3 text-xs text-[#a0aeaa]">No bookings</p>
                    ) : (
                      daily.map((event) => (
                        <div
                          key={`${event.booking_id}-${event.resource_id}`}
                          className="rounded-lg border border-[#d8e9e1] bg-[#f1f8f4] p-3"
                        >
                          <p className="text-[11px] font-bold text-[#0b766e]">
                            {time(event.starts_at)}–{time(event.ends_at)}
                          </p>
                          <p className="mt-1 text-xs font-semibold leading-snug text-[#142b2d]">
                            {event.resource_name}
                          </p>
                          <p className="mt-1 text-[10px] text-[#647876]">
                            {event.resource_type === "lab"
                              ? "Lab"
                              : "Equipment"}
                            {user?.role === "admin" && event.booked_by
                              ? ` · ${event.booked_by}`
                              : ""}
                          </p>
                          <p className="mt-1 line-clamp-2 text-[10px] text-[#647876]">
                            {event.purpose}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
