import { useEffect, useMemo, useState } from "react";

import AdminLayout from "../../layouts/AdminLayout";
import Icon from "../../components/Icon";
import useAuth from "../../hooks/useAuth";

import { getAdminBookings } from "../../services/admin.service";

// ================= STYLES =================

const cardClass = "rounded-xl border border-[#dce5e2] bg-white";

const inputClass =
  "h-10 rounded-lg border border-[#dce5e2] bg-white px-3 text-xs text-[#526e70] outline-none focus:border-[#0b766e]";

const buttonClass =
  "rounded-lg border border-[#dce5e2] bg-white px-3 py-2 text-xs font-semibold text-[#0b766e] hover:bg-[#eaf3ef] disabled:opacity-50";

// ================= BOOKING STATUSES =================

const statusConfig = {
  pending: {
    label: "Pending review",
    style: "bg-[#fcf2dc] text-[#946817]",
  },

  approved: {
    label: "Confirmed",
    style: "bg-[#e2f2eb] text-[#21694f]",
  },

  rejected: {
    label: "Rejected",
    style: "bg-[#fbe8e8] text-[#a33a3a]",
  },

  cancelled: {
    label: "Cancelled",
    style: "bg-[#eef0f1] text-[#526e70]",
  },

  checked_in: {
    label: "Checked in",
    style: "bg-[#dceef5] text-[#32657d]",
  },

  completed: {
    label: "Completed",
    style: "bg-[#e2f2eb] text-[#21694f]",
  },

  no_show: {
    label: "No-show",
    style: "bg-[#fbe8e8] text-[#a33a3a]",
  },
};

// ================= DATE HELPERS =================

function formatDate(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) {
    return "—";
  }

  return new Date(value).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

function formatTime(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) {
    return "—";
  }

  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Dhaka",
  });
}

function getDhakaDateKey(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function formatDuration(booking) {
  const minutes = Math.round(
    (new Date(booking.ends_at).getTime() -
      new Date(booking.starts_at).getTime()) /
      60000,
  );

  if (!Number.isFinite(minutes) || minutes < 0) {
    return "—";
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes} minutes`;

  if (remainingMinutes === 0) return `${hours} hours`;

  return `${hours}h ${remainingMinutes}m`;
}

function formatTimeRange(booking) {
  const start = formatTime(booking.starts_at);
  const end = formatTime(booking.ends_at);

  if (getDhakaDateKey(booking.starts_at) !== getDhakaDateKey(booking.ends_at)) {
    return `${start} – ${formatDate(booking.ends_at)}, ${end}`;
  }

  return `${start} – ${end}`;
}

// ================= STATUS BADGE =================

function StatusBadge({ status }) {
  const config = statusConfig[status] || {
    label: status || "Unknown",
    style: "bg-[#eef0f1] text-[#526e70]",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-medium ${config.style}`}
    >
      {config.label}
    </span>
  );
}

// ================= SUMMARY CARD =================

function SummaryCard({ label, value, icon, style }) {
  return (
    <article className={`${cardClass} flex items-center gap-4 p-4`}>
      <span
        className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${style}`}
      >
        <Icon name={icon} size={21} />
      </span>

      <div>
        <p className="text-sm text-[#647876]">{label}</p>

        <p className="mt-1 text-3xl font-semibold">{value}</p>
      </div>
    </article>
  );
}

// ================= BOOKING TABLE ROW =================

function BookingRow({ booking, selected, onSelect }) {
  const items = booking.items || [];
  const resource = items[0];

  return (
    <tr
      className={`border-b border-[#dce5e2] transition ${
        selected ? "bg-[#eaf6f1]" : "hover:bg-[#f4f7f6]"
      }`}
    >
      {/* Booking ID */}

      <td className="px-4 py-4">
        <p className="text-sm font-semibold">#{booking.id}</p>
      </td>

      {/* Student */}

      <td className="px-3 py-4">
        <p className="text-sm font-medium">
          {booking.student?.full_name || "Unknown user"}
        </p>

        <p className="mt-1 text-xs text-[#647876]">
          {booking.student?.university_id || `User #${booking.user_id}`}
        </p>
      </td>

      {/* Resource */}

      <td className="px-3 py-4">
        <p className="text-sm font-semibold">
          {resource?.resource_name || "Resource not specified"}

          {items.length > 1 && ` +${items.length - 1}`}
        </p>

        <p className="mt-1 text-xs text-[#647876]">
          {resource
            ? resource.resource_type === "lab"
              ? "Laboratory"
              : "Equipment"
            : "Resource"}
        </p>
      </td>

      {/* Date */}

      <td className="px-3 py-4">
        <p className="whitespace-nowrap text-xs font-medium">
          {formatDate(booking.starts_at)}
        </p>

        <p className="mt-1 text-xs text-[#647876]">
          {formatTimeRange(booking)}
        </p>
      </td>

      {/* Status */}

      <td className="px-3 py-4">
        <StatusBadge status={booking.status} />
      </td>

      {/* Action */}

      <td className="px-4 py-4 text-right">
        <button
          type="button"
          aria-pressed={selected}
          onClick={() => onSelect(booking.id)}
          className={
            selected
              ? "whitespace-nowrap rounded-md bg-[#0b766e] px-3 py-2 text-xs font-semibold text-white"
              : buttonClass
          }
        >
          View ›
        </button>
      </td>
    </tr>
  );
}

// ================= DETAILS FIELD =================

function DetailField({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="shrink-0 text-[#647876]">{label}</span>

      <span className="min-w-0 break-words text-right font-semibold">
        {value}
      </span>
    </div>
  );
}

// ================= BOOKING DETAILS =================

function BookingDetails({ booking }) {
  if (!booking) {
    return (
      <section className={`${cardClass} p-6 text-center`}>
        <div className="mx-auto flex size-14 items-center justify-center rounded-xl bg-[#eaf3ef] text-[#0b766e]">
          <Icon name="calendar" size={27} />
        </div>

        <h3 className="mt-4 text-lg font-semibold">Booking details</h3>

        <p className="mt-3 text-sm text-[#647876]">
          Select a booking to view its complete information.
        </p>
      </section>
    );
  }

  const items = booking.items || [];

  return (
    <section className={`${cardClass} p-5`}>
      {/* Heading */}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Booking details</h3>

          <p className="mt-1 text-xs text-[#647876]">Booking #{booking.id}</p>
        </div>

        <StatusBadge status={booking.status} />
      </div>

      {/* Student Information */}

      <div className="mt-5 border-b border-[#dce5e2] pb-5">
        <h4 className="mb-4 text-sm font-semibold">Student information</h4>

        <div className="space-y-4">
          <DetailField
            label="Full name"
            value={booking.student?.full_name || "Unknown user"}
          />

          <DetailField
            label="University ID"
            value={booking.student?.university_id || "Not specified"}
          />

          <DetailField
            label="Email"
            value={booking.student?.email || "Not available"}
          />
        </div>
      </div>

      {/* Resources */}

      <div className="mt-5 border-b border-[#dce5e2] pb-5">
        <h4 className="mb-4 text-sm font-semibold">Reserved resources</h4>

        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-lg bg-[#eaf3ef] p-3">
              <div className="flex items-start gap-3">
                <span className="rounded-lg bg-white p-2 text-[#0b766e]">
                  <Icon
                    name={item.resource_type === "lab" ? "building" : "monitor"}
                    size={20}
                  />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{item.resource_name}</p>

                  <p className="mt-1 text-xs text-[#647876]">
                    {item.resource_type === "lab" ? "Laboratory" : "Equipment"}
                  </p>

                  <p className="mt-1 text-xs text-[#647876]">
                    {item.location || "Location not specified"}
                  </p>

                  <div className="mt-2">
                    <StatusBadge status={item.status} />
                  </div>
                </div>
              </div>
            </div>
          ))}

          {items.length === 0 && (
            <p className="rounded-lg bg-[#f4f7f6] p-3 text-xs">
              No associated resources.
            </p>
          )}
        </div>
      </div>

      {/* Booking Information */}

      <div className="mt-5 border-b border-[#dce5e2] pb-5">
        <h4 className="mb-4 text-sm font-semibold">Reservation information</h4>

        <div className="space-y-4">
          <DetailField
            label="Booking date"
            value={formatDate(booking.starts_at)}
          />

          <DetailField
            label="Start time"
            value={`${formatTime(booking.starts_at)} (Dhaka)`}
          />

          <DetailField
            label="End time"
            value={`${formatTime(booking.ends_at)} (Dhaka)`}
          />

          <DetailField label="Duration" value={formatDuration(booking)} />
        </div>
      </div>

      {/* Actual Check-in Information */}

      <div className="mt-5 border-b border-[#dce5e2] pb-5">
        <h4 className="mb-4 text-sm font-semibold">Check-in information</h4>

        <div className="space-y-4">
          <DetailField
            label="Actual arrival time"
            value={
              booking.checked_in_at
                ? `${formatDate(booking.checked_in_at)} ${formatTime(
                    booking.checked_in_at,
                  )} (Dhaka)`
                : "Not checked in"
            }
          />

          <DetailField
            label="Checked in by"
            value={booking.checked_in_by_name || "Not available"}
          />
        </div>
      </div>

      {/* Purpose */}

      <div className="mt-5">
        <h4 className="text-sm font-semibold">Booking purpose</h4>

        <p className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-[#dce5e2] bg-[#f4f7f6] p-3 text-sm leading-relaxed">
          {booking.purpose || "No purpose provided."}
        </p>
      </div>

      {/* Read-only Notice */}

      <div className="mt-5 rounded-lg bg-[#f4f7f6] p-3 text-xs leading-relaxed text-[#647876]">
        <Icon name="check" size={15} />
        This is a historical booking record. No changes can be made from this
        page.
      </div>
    </section>
  );
}

// ================= BOOKING HISTORY PAGE =================

export default function BookingHistory() {
  const { token } = useAuth();

  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [typeFilter, setTypeFilter] = useState("all");

  const [fromDate, setFromDate] = useState("");

  const [toDate, setToDate] = useState("");

  const [selectedId, setSelectedId] = useState(null);

  // ================= FETCH BOOKINGS =================

  useEffect(() => {
    const controller = new AbortController();

    async function loadBookings() {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminBookings(token, controller.signal);

        if (!controller.signal.aborted) {
          setBookings(data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message || "Unable to retrieve bookings");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadBookings();

    return () => controller.abort();
  }, [token, retry]);

  // ================= SUMMARY STATISTICS =================

  const completedCount = bookings.filter(
    (booking) => booking.status === "completed",
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => booking.status === "cancelled",
  ).length;

  const rejectedCount = bookings.filter(
    (booking) => booking.status === "rejected",
  ).length;

  const noShowCount = bookings.filter(
    (booking) => booking.status === "no_show",
  ).length;

  // ================= FILTER BOOKINGS =================

  const filteredBookings = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return bookings.filter((booking) => {
      const items = booking.items || [];

      const resourceText = items
        .map(
          (item) =>
            `${item.resource_name || ""} ${
              item.resource_type || ""
            } ${item.location || ""}`,
        )
        .join(" ");

      const searchableText = `
        ${booking.id}
        ${booking.student?.full_name || ""}
        ${booking.student?.university_id || ""}
        ${booking.student?.email || ""}
        ${booking.purpose || ""}
        ${resourceText}
        ${booking.status}
        ${statusConfig[booking.status]?.label || ""}
      `.toLowerCase();

      const matchesSearch = searchableText.includes(searchText);

      const matchesStatus =
        statusFilter === "all" || booking.status === statusFilter;

      const matchesType =
        typeFilter === "all" ||
        items.some((item) => item.resource_type === typeFilter);

      const bookingDate = getDhakaDateKey(booking.starts_at);

      const matchesFromDate = !fromDate || bookingDate >= fromDate;

      const matchesToDate = !toDate || bookingDate <= toDate;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesType &&
        matchesFromDate &&
        matchesToDate
      );
    });
  }, [bookings, search, statusFilter, typeFilter, fromDate, toDate]);

  // Newest bookings first.

  const sortedBookings = useMemo(() => {
    return [...filteredBookings].sort((a, b) => {
      return (
        new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime() ||
        String(b.id).localeCompare(String(a.id), undefined, {
          numeric: true,
        })
      );
    });
  }, [filteredBookings]);

  // ================= SELECTED BOOKING =================

  const selectedBooking =
    sortedBookings.find(
      (booking) => String(booking.id) === String(selectedId),
    ) ||
    sortedBookings[0] ||
    null;

  // ================= RESET FILTERS =================

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setTypeFilter("all");
    setFromDate("");
    setToDate("");
    setSelectedId(null);
  }

  // ================= PAGE CONTENT =================

  return (
    <AdminLayout pageTitle="Booking history">
      {/* ================= HEADING ================= */}

      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Booking History</h2>

          <p className="mt-2 text-sm text-[#647876]">
            View and review all student laboratory and equipment reservations.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#dce5e2] bg-white px-4 py-3 text-sm font-semibold text-[#0b766e]">
          <Icon name="clock" size={18} />
          Historical records
        </div>
      </section>

      {/* ================= SUMMARY CARDS ================= */}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard
          label="Total bookings"
          value={loading || error ? "—" : bookings.length}
          icon="calendar"
          style="bg-[#eaf3ef] text-[#0b766e]"
        />

        <SummaryCard
          label="Completed"
          value={loading || error ? "—" : completedCount}
          icon="check"
          style="bg-[#e2f2eb] text-[#21694f]"
        />

        <SummaryCard
          label="Cancelled"
          value={loading || error ? "—" : cancelledCount}
          icon="clock"
          style="bg-[#eef0f1] text-[#526e70]"
        />

        <SummaryCard
          label="Rejected"
          value={loading || error ? "—" : rejectedCount}
          icon="filter"
          style="bg-[#fbe8e8] text-[#a33a3a]"
        />

        <SummaryCard
          label="No-show"
          value={loading || error ? "—" : noShowCount}
          icon="users"
          style="bg-[#dceef5] text-[#32657d]"
        />
      </section>

      {/* ================= HISTORY WORKSPACE ================= */}

      <section className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* ================= LEFT: HISTORY TABLE ================= */}

        <article className={`${cardClass} min-w-0 overflow-hidden`}>
          {/* Header */}

          <div className="p-5">
            <h3 className="text-lg font-semibold">All booking records</h3>

            <p className="mt-1 text-xs text-[#647876]">
              Search, filter and inspect historical reservations.
            </p>
          </div>

          {/* Search */}

          <div className="space-y-3 border-y border-[#dce5e2] p-5">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#647876]">
                <Icon name="search" size={16} />
              </span>

              <input
                type="search"
                aria-label="Search booking history"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setSelectedId(null);
                }}
                placeholder="Search student, ID, resource or purpose..."
                className={`${inputClass} w-full pl-9`}
              />
            </div>

            {/* Filters */}

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                aria-label="Filter booking status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setSelectedId(null);
                }}
                className={inputClass}
              >
                <option value="all">All statuses</option>

                {Object.entries(statusConfig).map(([status, config]) => (
                  <option key={status} value={status}>
                    {config.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter resource type"
                value={typeFilter}
                onChange={(event) => {
                  setTypeFilter(event.target.value);
                  setSelectedId(null);
                }}
                className={inputClass}
              >
                <option value="all">All resources</option>
                <option value="lab">Laboratories</option>
                <option value="equipment">Equipment</option>
              </select>

              <div>
                <label className="mb-1 block text-xs text-[#647876]">
                  From date
                </label>

                <input
                  type="date"
                  value={fromDate}
                  onChange={(event) => {
                    setFromDate(event.target.value);
                    setSelectedId(null);
                  }}
                  aria-label="Filter from date"
                  className={`${inputClass} w-full`}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#647876]">
                  To date
                </label>

                <input
                  type="date"
                  value={toDate}
                  onChange={(event) => {
                    setToDate(event.target.value);
                    setSelectedId(null);
                  }}
                  aria-label="Filter to date"
                  className={`${inputClass} w-full`}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[#647876]">
                {sortedBookings.length} matching records
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#0b766e] hover:underline"
              >
                Reset filters
              </button>
            </div>
          </div>

          {/* Refresh */}

          <div className="flex items-center justify-between border-b border-[#dce5e2] px-5 py-3">
            <p className="text-xs font-semibold text-[#526e70]">
              Booking records
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={() => setRetry((value) => value + 1)}
              className="text-xs font-semibold text-[#0b766e] hover:underline disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {/* Loading */}

          {loading && (
            <div role="status" className="p-12 text-center">
              <div className="mx-auto size-9 animate-spin rounded-full border-4 border-[#d5f3e7] border-t-[#0b766e]" />

              <p className="mt-4 text-sm text-[#647876]">
                Loading booking history...
              </p>
            </div>
          )}

          {/* Error */}

          {!loading && error && (
            <div
              role="alert"
              className="m-5 rounded-lg border border-red-200 bg-red-50 p-4"
            >
              <p className="text-sm font-semibold text-red-700">
                Unable to retrieve booking history
              </p>

              <p className="mt-2 text-xs text-red-600">{error}</p>

              <button
                type="button"
                onClick={() => setRetry((value) => value + 1)}
                className={`${buttonClass} mt-4`}
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty */}

          {!loading && !error && sortedBookings.length === 0 && (
            <div className="p-12 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-lg bg-[#eaf3ef] text-[#0b766e]">
                <Icon name="calendar" size={24} />
              </span>

              <h3 className="mt-4 font-semibold">No matching bookings</h3>

              <p className="mt-2 text-xs text-[#647876]">
                Try changing your search or filters.
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className={`${buttonClass} mt-4`}
              >
                Reset filters
              </button>
            </div>
          )}

          {/* Booking Table */}

          {!loading && !error && sortedBookings.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="border-b border-[#dce5e2] bg-[#f4f7f6] text-xs text-[#526e70]">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Booking
                    </th>

                    <th scope="col" className="px-3 py-3">
                      Student
                    </th>

                    <th scope="col" className="px-3 py-3">
                      Resource
                    </th>

                    <th scope="col" className="px-3 py-3">
                      Date and time
                    </th>

                    <th scope="col" className="px-3 py-3">
                      Status
                    </th>

                    <th scope="col" className="px-4 py-3 text-right">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {sortedBookings.map((booking) => (
                    <BookingRow
                      key={booking.id}
                      booking={booking}
                      selected={
                        String(selectedBooking?.id) === String(booking.id)
                      }
                      onSelect={setSelectedId}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer */}

          {!loading && !error && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dce5e2] px-5 py-4 text-xs text-[#647876]">
              <span>
                Showing {sortedBookings.length} of {bookings.length} bookings
              </span>

              <span>Dhaka time (UTC+06:00)</span>
            </div>
          )}
        </article>

        {/* ================= RIGHT: DETAILS ================= */}

        <div className="min-w-0 xl:sticky xl:top-6">
          <BookingDetails booking={loading || error ? null : selectedBooking} />
        </div>
      </section>
    </AdminLayout>
  );
}
