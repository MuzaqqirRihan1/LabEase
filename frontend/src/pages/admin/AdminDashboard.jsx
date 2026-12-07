import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import AdminLayout from "../../layouts/AdminLayout";
import Icon from "../../components/Icon";
import useAuth from "../../hooks/useAuth";

import { getAdminBookings } from "../../services/admin.service";

// ================= STYLES =================

const cardClass = "rounded-xl border border-[#dce5e2] bg-white";

const primaryClass =
  "rounded-lg bg-[#0b766e] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#095e58]";

const buttonClass =
  "rounded-md border border-[#dce5e2] bg-white px-3 py-2 text-xs font-semibold text-[#0b766e] hover:bg-[#eaf3ef] disabled:opacity-50";

const chartStatuses = [
  {
    status: "pending",
    label: "Pending review",
    color: "#d6ad58",
  },
  {
    status: "approved",
    label: "Confirmed",
    color: "#0b766e",
  },
  {
    status: "cancelled",
    label: "Cancelled",
    color: "#a8b9bc",
  },
];

// ================= DATE HELPERS =================

function formatDate(value, options = {}) {
  return new Date(value).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
    timeZone: "Asia/Dhaka",
  });
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Dhaka",
  });
}

function formatTimeRange(booking) {
  const start = formatTime(booking.starts_at);
  const end = formatTime(booking.ends_at);

  if (campusDate(booking.starts_at) !== campusDate(booking.ends_at)) {
    return `${start} – ${formatDate(booking.ends_at)}, ${end}`;
  }

  return `${start}–${end}`;
}

function campusDate(value = Date.now()) {
  const timestamp = new Date(value).getTime();

  return new Date(timestamp + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function addDays(date, days) {
  const value = new Date(`${date}T00:00:00Z`);

  value.setUTCDate(value.getUTCDate() + days);

  return value.toISOString().slice(0, 10);
}

function formatChartDate(date, options) {
  return new Date(`${date}T00:00:00+06:00`).toLocaleDateString("en-GB", {
    ...options,
    timeZone: "Asia/Dhaka",
  });
}

// ================= RESOURCE HELPERS =================

function resourceName(booking) {
  const items = booking.items || [];

  const first = items[0];

  return (
    (first?.resource_name || "Unknown resource") +
    (items.length > 1 ? ` +${items.length - 1}` : "")
  );
}

function resourceDescription(booking) {
  const resource = booking.items?.[0];

  if (!resource) {
    return "Resource not specified";
  }

  const type = resource.resource_type === "lab" ? "Lab" : "Equipment";

  return resource.location ? `${type} · ${resource.location}` : type;
}

// ================= SUMMARY CARD =================

function SummaryCard({ label, value, icon, style }) {
  return (
    <article className={`${cardClass} flex items-center gap-4 p-5`}>
      <span
        className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${style}`}
      >
        <Icon name={icon} size={22} />
      </span>

      <div>
        <p className="text-sm text-[#647876]">{label}</p>

        <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
      </div>
    </article>
  );
}

// ================= BOOKINGS BY DAY CHART =================

function BookingActivityChart({ bookings, today, loading, error }) {
  // Display seven calendar days starting today.

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(today, index);

    const dailyBookings = bookings.filter(
      (booking) => campusDate(booking.starts_at) === date,
    );

    const pending = dailyBookings.filter(
      (booking) => booking.status === "pending",
    ).length;

    const approved = dailyBookings.filter(
      (booking) => booking.status === "approved",
    ).length;

    const cancelled = dailyBookings.filter(
      (booking) => booking.status === "cancelled",
    ).length;

    return {
      date,
      pending,
      approved,
      cancelled,
      total: pending + approved + cancelled,
    };
  });

  const peak = Math.max(1, ...days.map((day) => day.total));

  const tickCount = Math.min(4, peak);

  const tickStep = Math.max(1, Math.ceil(peak / tickCount));

  const maxValue = tickStep * tickCount;

  const ticks = Array.from(
    { length: tickCount + 1 },
    (_, index) => maxValue - index * tickStep,
  );

  return (
    <article className={`${cardClass} min-w-0 p-5`}>
      {/* Chart Header */}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Bookings by day</h3>

          <p className="mt-1 text-sm text-[#647876]">
            Requested slots by status
          </p>
        </div>

        <span className="rounded-md border border-[#dce5e2] bg-[#f4f7f6] px-3 py-2 text-xs text-[#526e70]">
          {formatChartDate(days[0].date, {
            day: "numeric",
            month: "short",
          })}

          {" – "}

          {formatChartDate(days[6].date, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
      </div>

      {/* Chart Legend */}

      <div className="mt-5 flex flex-wrap gap-4">
        {chartStatuses.map((item) => (
          <div
            key={item.status}
            className="flex items-center gap-2 text-xs text-[#647876]"
          >
            <span
              className="size-2.5 rounded-sm"
              style={{
                backgroundColor: item.color,
              }}
            />

            {item.label}
          </div>
        ))}
      </div>

      {loading || error ? (
        <div className="flex h-48 items-center justify-center text-sm text-[#647876]">
          {loading
            ? "Loading booking activity..."
            : "Booking activity is unavailable."}
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <div className="min-w-[440px]">
            {/* Chart Plot */}

            <div className="grid grid-cols-[24px_minmax(0,1fr)]">
              {/* Y Axis */}

              <div className="relative h-36">
                {ticks.map((tick) => (
                  <span
                    key={tick}
                    className="absolute left-0 -translate-y-1/2 text-[10px] text-[#647876]"
                    style={{
                      top: `${(1 - tick / maxValue) * 100}%`,
                    }}
                  >
                    {tick}
                  </span>
                ))}
              </div>

              {/* Grid and Bars */}

              <div className="relative h-36">
                {/* Horizontal Grid Lines */}

                {ticks.map((tick) => (
                  <div
                    key={tick}
                    className="absolute left-0 right-0 border-t border-[#dce5e2]"
                    style={{
                      top: `${(1 - tick / maxValue) * 100}%`,
                    }}
                  />
                ))}

                {/* Stacked Bars */}

                <div className="relative grid h-full grid-cols-7">
                  {days.map((day) => (
                    <div
                      key={day.date}
                      className="flex h-full items-end justify-center px-2"
                    >
                      <div
                        role="img"
                        aria-label={`${day.date}: ${day.pending} pending, ${day.approved} confirmed, ${day.cancelled} cancelled`}
                        title={`${day.date}\nPending: ${day.pending}\nConfirmed: ${day.approved}\nCancelled: ${day.cancelled}`}
                        className="flex w-full max-w-[48px] flex-col-reverse overflow-hidden rounded-t"
                        style={{
                          height: `${(day.total / maxValue) * 100}%`,
                        }}
                      >
                        {chartStatuses.map((item) => {
                          const count = day[item.status];

                          if (count === 0) return null;

                          return (
                            <div
                              key={item.status}
                              style={{
                                flexGrow: count,
                                flexBasis: 0,
                                backgroundColor: item.color,
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* X Axis */}

            <div className="ml-6 mt-3 grid grid-cols-7">
              {days.map((day) => (
                <div
                  key={day.date}
                  className="text-center text-[10px] text-[#526e70]"
                >
                  {formatChartDate(day.date, {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                </div>
              ))}
            </div>
          </div>

          {days.every((day) => day.total === 0) && (
            <p className="mt-4 text-center text-xs text-[#647876]">
              No matching reservations in this date range.
            </p>
          )}
        </div>
      )}
    </article>
  );
}

// ================= UPCOMING RESERVATION CARD =================

function UpcomingReservation({ booking }) {
  const resource = booking.items?.[0];

  const date = new Date(booking.starts_at);

  return (
    <div className="flex items-center gap-3 rounded-lg border border-[#dce5e2] bg-[#f4f7f6] p-3">
      {/* Date Block */}

      <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-lg bg-[#eaf3ef] text-[#0b766e]">
        <span className="text-lg font-semibold">
          {date.toLocaleDateString("en-GB", {
            day: "2-digit",
            timeZone: "Asia/Dhaka",
          })}
        </span>

        <span className="text-[10px] font-semibold uppercase">
          {date.toLocaleDateString("en-GB", {
            weekday: "short",
            timeZone: "Asia/Dhaka",
          })}
        </span>
      </div>

      {/* Reservation Details */}

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{resourceName(booking)}</p>

        <p className="mt-1 text-xs text-[#647876]">
          {resourceDescription(booking)}
        </p>

        <div className="mt-1 flex items-center gap-1.5 text-xs text-[#647876]">
          <Icon name="clock" size={13} />

          {formatTimeRange(booking)}
        </div>
      </div>

      <span className="text-[#0b766e]">
        <Icon
          name={
            resource?.resource_type === "equipment" ? "monitor" : "building"
          }
          size={18}
        />
      </span>
    </div>
  );
}

// ================= ADMIN DASHBOARD =================

export default function AdminDashboard() {
  const { token } = useAuth();

  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  const [now, setNow] = useState(() => Date.now());

  // ================= LOAD REAL BOOKING DATA =================

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminBookings(token, controller.signal);

        if (!controller.signal.aborted) {
          setBookings(data);
          setNow(Date.now());
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message || "Unable to load dashboard data.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, [token, retry]);

  // Keep date and time classification current.

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  // ================= SUMMARY STATISTICS =================

  const pendingBookings = bookings
    .filter((booking) => booking.status === "pending")
    .sort(
      (a, b) =>
        new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
    );

  const approvedBookings = bookings.filter(
    (booking) => booking.status === "approved",
  );

  const cancelledBookings = bookings.filter(
    (booking) => booking.status === "cancelled",
  );

  // ================= UPCOMING RESERVATIONS =================

  const upcomingReservations = approvedBookings
    .filter((booking) => new Date(booking.starts_at).getTime() > now)
    .sort(
      (a, b) =>
        new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
    );

  const visibleUpcoming = upcomingReservations.slice(0, 3);

  const visiblePending = pendingBookings.slice(0, 5);

  const today = campusDate(now);

  function displayCount(value) {
    return loading || error ? "—" : value;
  }

  // ================= NAVIGATION =================

  function openBookingQueue() {
    navigate("/admin/bookings?tab=pending");
  }

  function reviewBooking(bookingId) {
    navigate(`/admin/bookings?booking_id=${encodeURIComponent(bookingId)}`);
  }

  // ================= PAGE CONTENT =================

  return (
    <AdminLayout pageTitle="Dashboard">
      {/* ================= PAGE HEADING ================= */}

      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Admin dashboard</h2>

          <p className="mt-2 text-sm text-[#647876]">
            Track booking activity, review student and teacher requests, and see
            what’s coming up.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => setRetry((previous) => previous + 1)}
            className={buttonClass}
          >
            Refresh
          </button>

          <div className="flex items-center gap-2 rounded-lg border border-[#dce5e2] bg-white px-4 py-3 text-sm font-semibold text-[#0b766e]">
            <Icon name="calendar" size={18} />
            All dates
          </div>
        </div>
      </section>

      {/* ================= ERROR MESSAGE ================= */}

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <p className="font-semibold">Unable to load dashboard</p>

          <p className="mt-2">{error}</p>

          <button
            type="button"
            onClick={() => setRetry((previous) => previous + 1)}
            className="mt-3 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* ================= SUMMARY CARDS ================= */}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total bookings"
          value={displayCount(bookings.length)}
          icon="calendar"
          style="bg-[#eaf3ef] text-[#0b766e]"
        />

        <SummaryCard
          label="Pending review"
          value={displayCount(pendingBookings.length)}
          icon="clock"
          style="bg-[#fcf2dc] text-[#946817]"
        />

        <SummaryCard
          label="Confirmed"
          value={displayCount(approvedBookings.length)}
          icon="check"
          style="bg-[#e2f2eb] text-[#21694f]"
        />

        <SummaryCard
          label="Cancelled"
          value={displayCount(cancelledBookings.length)}
          icon="clock"
          style="bg-[#eef0f1] text-[#526e70]"
        />
      </section>

      {/* ================= CHART AND UPCOMING ================= */}

      <section className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,2.15fr)_minmax(0,1fr)]">
        {/* Bookings by Day */}

        <BookingActivityChart
          bookings={bookings}
          today={today}
          loading={loading}
          error={error}
        />

        {/* Upcoming Reservations */}

        <article className={`${cardClass} min-w-0 p-5`}>
          <h3 className="text-lg font-semibold">Upcoming reservations</h3>

          <p className="mt-1 text-sm text-[#647876]">
            Confirmed bookings · Dhaka time
          </p>

          <div className="mt-4 space-y-3">
            {loading ? (
              <p className="py-8 text-center text-sm text-[#647876]">
                Loading reservations...
              </p>
            ) : error ? (
              <p className="py-8 text-center text-sm text-[#647876]">
                Reservation data is unavailable.
              </p>
            ) : visibleUpcoming.length === 0 ? (
              <div className="rounded-lg bg-[#f4f7f6] p-6 text-center">
                <span className="inline-flex text-[#0b766e]">
                  <Icon name="calendar" size={26} />
                </span>

                <p className="mt-3 text-sm font-medium">
                  No upcoming reservations
                </p>

                <p className="mt-2 text-xs text-[#647876]">
                  Approved future bookings will appear here.
                </p>
              </div>
            ) : (
              visibleUpcoming.map((booking) => (
                <UpcomingReservation key={booking.id} booking={booking} />
              ))
            )}
          </div>

          {!loading && !error && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#647876]">
                Showing {visibleUpcoming.length} of{" "}
                {upcomingReservations.length}
              </p>

              <button
                type="button"
                onClick={() => navigate("/admin/bookings")}
                className="text-xs font-semibold text-[#0b766e] hover:underline"
              >
                View bookings →
              </button>
            </div>
          )}
        </article>
      </section>

      {/* ================= PENDING REVIEW TABLE ================= */}

      <section className={`${cardClass} mt-6 overflow-hidden`}>
        {/* Section Heading */}

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold">Pending review</h3>

              <span className="rounded-md bg-[#fcf2dc] px-2 py-1 text-xs font-semibold text-[#946817]">
                {displayCount(pendingBookings.length)}
              </span>
            </div>

            <p className="mt-2 text-sm text-[#647876]">
              Student and teacher requests that need a decision
            </p>
          </div>

          <button
            type="button"
            onClick={openBookingQueue}
            className={primaryClass}
          >
            Open booking queue →
          </button>
        </div>

        {/* Loading State */}

        {loading && (
          <div className="border-t border-[#dce5e2] p-10 text-center">
            <div className="mx-auto size-8 animate-spin rounded-full border-4 border-[#d5f3e7] border-t-[#0b766e]" />

            <p className="mt-3 text-sm text-[#647876]">
              Loading pending requests...
            </p>
          </div>
        )}

        {/* Error State */}

        {!loading && error && (
          <div className="border-t border-[#dce5e2] p-8 text-center text-sm text-[#647876]">
            Pending requests are unavailable.
          </div>
        )}

        {/* Empty State */}

        {!loading && !error && visiblePending.length === 0 && (
          <div className="border-t border-[#dce5e2] p-10 text-center">
            <span className="inline-flex rounded-xl bg-[#eaf3ef] p-3 text-[#0b766e]">
              <Icon name="check" size={26} />
            </span>

            <h4 className="mt-4 font-semibold">You're all caught up!</h4>

            <p className="mt-2 text-sm text-[#647876]">
              There are no pending booking requests.
            </p>
          </div>
        )}

        {/* Booking Table */}

        {!loading && !error && visiblePending.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead className="border-y border-[#dce5e2] bg-[#f4f7f6] text-xs text-[#526e70]">
                <tr>
                  <th scope="col" className="px-5 py-3">
                    Resource
                  </th>

                  <th scope="col" className="px-4 py-3">
                    Requested by
                  </th>

                  <th scope="col" className="px-4 py-3">
                    Requested slot
                  </th>

                  <th scope="col" className="px-5 py-3 text-right">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {visiblePending.map((booking) => (
                  <tr
                    key={booking.id}
                    className="border-b border-[#dce5e2] transition hover:bg-[#f4f7f6]"
                  >
                    {/* Resource */}

                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold">
                        {resourceName(booking)}
                      </p>

                      <p className="mt-1 text-xs text-[#647876]">
                        #{booking.id} · {resourceDescription(booking)}
                      </p>
                    </td>

                    {/* Student */}

                    <td className="px-4 py-4">
                      <p className="text-sm font-medium">
                        {booking.student?.full_name || "Unknown user"}
                      </p>

                      <p className="mt-1 text-xs text-[#647876]">
                        {booking.student?.university_id ||
                          `User #${booking.user_id}`}
                      </p>
                    </td>

                    {/* Requested Time */}

                    <td className="px-4 py-4">
                      <p className="text-xs text-[#526e70]">
                        {formatDate(booking.starts_at, { year: undefined })}

                        {" · "}

                        {formatTimeRange(booking)}
                      </p>

                      {new Date(booking.starts_at).getTime() <= now && (
                        <p className="mt-1 text-[10px] font-medium text-[#946817]">
                          Start time passed
                        </p>
                      )}
                    </td>

                    {/* Review Button */}

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => reviewBooking(booking.id)}
                        className={`${buttonClass} whitespace-nowrap`}
                      >
                        Review ›
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && (
          <div className="px-5 py-4 text-xs text-[#647876]">
            Showing {visiblePending.length} of {pendingBookings.length} pending
            requests
          </div>
        )}
      </section>
    </AdminLayout>
  );
}
