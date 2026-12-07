import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import TeacherLayout from "../../layouts/TeacherLayout";
import Icon from "../../components/Icon";
import useAuth from "../../hooks/useAuth";

import { getMyBookings } from "../../services/booking.service";

// ================= STYLES =================

const PAGE_SIZE = 6;

const cardClass = "rounded-xl border border-[#dce5e2] bg-white";

const inputClass =
  "h-10 min-w-0 rounded-lg border border-[#dce5e2] bg-white px-3 text-sm text-[#526e70] outline-none focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]";

const buttonClass =
  "rounded-lg border border-[#dce5e2] bg-white px-4 py-2.5 text-sm font-semibold text-[#0b766e] transition hover:bg-[#eaf3ef] disabled:cursor-not-allowed disabled:opacity-40";

// ================= STATUS CONFIGURATION =================

const statusConfig = {
  completed: {
    label: "Completed",
    style: "bg-[#e2f2eb] text-[#21694f]",
    icon: "check",
  },

  cancelled: {
    label: "Cancelled",
    style: "bg-[#eef0f1] text-[#526e70]",
    icon: "clock",
  },

  rejected: {
    label: "Rejected",
    style: "bg-[#fbe8e8] text-[#a33a3a]",
    icon: "clock",
  },

  no_show: {
    label: "No-show",
    style: "bg-[#fbe8e8] text-[#a33a3a]",
    icon: "clock",
  },

  pending: {
    label: "Pending review",
    style: "bg-[#fcf2dc] text-[#946817]",
    icon: "clock",
  },

  approved: {
    label: "Confirmed",
    style: "bg-[#e2f2eb] text-[#21694f]",
    icon: "check",
  },

  checked_in: {
    label: "Checked in",
    style: "bg-[#dceef5] text-[#32657d]",
    icon: "check",
  },
};

function getStatusConfig(status) {
  return (
    statusConfig[status] || {
      label: String(status || "Unknown").replaceAll("_", " "),
      style: "bg-[#eef0f1] text-[#647876]",
      icon: "clock",
    }
  );
}

// ================= DATE AND TIME HELPERS =================

function formatDate(value) {
  if (!value) return "Not specified";

  return new Date(value).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

function formatTime(value) {
  if (!value) return "—";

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

  if (formatDate(booking.starts_at) !== formatDate(booking.ends_at)) {
    return `${start} – ${formatDate(booking.ends_at)}, ${end}`;
  }

  return `${start}–${end}`;
}

function getCampusDate(value) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Dhaka",
  }).formatToParts(new Date(value));

  const year = parts.find((part) => part.type === "year").value;

  const month = parts.find((part) => part.type === "month").value;

  const day = parts.find((part) => part.type === "day").value;

  return `${year}-${month}-${day}`;
}

// ================= HISTORICAL BOOKING CHECK =================

function isHistoricalBooking(booking, now) {
  const activeStatuses = ["pending", "approved", "checked_in"];

  return (
    !activeStatuses.includes(booking.status) ||
    new Date(booking.ends_at).getTime() <= now
  );
}

// ================= SUMMARY CARD =================

function SummaryCard({ label, value, icon, style }) {
  return (
    <article className={`${cardClass} flex items-center gap-4 p-5`}>
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-lg ${style}`}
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

// ================= STATUS BADGE =================

function StatusBadge({ status }) {
  const config = getStatusConfig(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${config.style}`}
    >
      <Icon name={config.icon} size={13} />

      {config.label}
    </span>
  );
}

// ================= BOOKING HISTORY ROW =================

function HistoryRow({ booking, selected, onDetails }) {
  const items = booking.items || [];
  const resource = items[0];

  const isLab = resource?.resource_type === "lab";

  return (
    <tr className="border-b border-[#e4ebe8] transition hover:bg-[#f4f8f6]">
      {/* Resource */}

      <td className="px-6 py-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#eaf3ef] text-[#0b766e]">
            <Icon name={isLab ? "building" : "monitor"} size={19} />
          </span>

          <div>
            <p className="text-sm font-semibold text-[#142b2d]">
              {resource?.resource_name || "Resource not specified"}

              {items.length > 1 && ` +${items.length - 1}`}
            </p>

            <p className="mt-1 text-xs text-[#647876]">
              {resource ? (isLab ? "Lab" : "Equipment") : "Resource"}

              {resource?.location ? ` · ${resource.location}` : ""}
            </p>
          </div>
        </div>
      </td>

      {/* Date */}

      <td className="whitespace-nowrap px-4 py-5 text-sm">
        {formatDate(booking.starts_at)}
      </td>

      {/* Time */}

      <td className="px-4 py-5 text-sm">{formatTimeRange(booking)}</td>

      {/* Status */}

      <td className="px-4 py-5">
        <StatusBadge status={booking.status} />
      </td>

      {/* Action */}

      <td className="px-6 py-5 text-right">
        <button
          type="button"
          aria-expanded={selected}
          onClick={() => onDetails(booking.id)}
          className="whitespace-nowrap rounded-md border border-[#dce5e2] bg-white px-4 py-2 text-xs font-semibold text-[#0b766e] hover:bg-[#eaf3ef]"
        >
          {selected ? "Hide details" : "View details →"}
        </button>
      </td>
    </tr>
  );
}

// ================= HISTORICAL BOOKING DETAILS =================

function HistoryDetails({ booking, onClose }) {
  const duration = Math.round(
    (new Date(booking.ends_at).getTime() -
      new Date(booking.starts_at).getTime()) /
      60000,
  );

  return (
    <section className={`${cardClass} mt-6 p-6`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold">Booking details</h3>

          <p className="mt-2 text-xs text-[#647876]">
            Booking reference #{booking.id}
          </p>
        </div>

        <button type="button" onClick={onClose} className={buttonClass}>
          Close
        </button>
      </div>

      {/* Booking Information */}

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs text-[#647876]">Reservation date</p>

          <p className="mt-2 text-sm font-semibold">
            {formatDate(booking.starts_at)}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#647876]">Time (Dhaka)</p>

          <p className="mt-2 text-sm font-semibold">
            {formatTimeRange(booking)}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#647876]">Duration</p>

          <p className="mt-2 text-sm font-semibold">{duration} minutes</p>
        </div>

        <div>
          <p className="mb-2 text-xs text-[#647876]">Status</p>

          <StatusBadge status={booking.status} />
        </div>
      </div>

      {/* Reserved Resources */}

      <div className="mt-6 border-t border-[#dce5e2] pt-5">
        <h4 className="text-sm font-semibold">Reserved resources</h4>

        <div className="mt-3 space-y-3">
          {(booking.items || []).map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#f4f7f6] p-4"
            >
              <div className="flex items-center gap-3">
                <span className="text-[#0b766e]">
                  <Icon
                    name={item.resource_type === "lab" ? "building" : "monitor"}
                    size={20}
                  />
                </span>

                <div>
                  <p className="text-sm font-semibold">{item.resource_name}</p>

                  <p className="mt-1 text-xs text-[#647876]">
                    {item.location || "Location not specified"}
                  </p>
                </div>
              </div>

              <StatusBadge status={item.status} />
            </div>
          ))}
        </div>
      </div>

      {/* Booking Purpose */}

      <div className="mt-6 border-t border-[#dce5e2] pt-5">
        <h4 className="text-sm font-semibold">Booking purpose</h4>

        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#526e70]">
          {booking.purpose || "No purpose provided."}
        </p>
      </div>

      {/* Historical Record Notice */}

      <div className="mt-5 rounded-lg bg-[#f4f7f6] p-4 text-xs leading-relaxed text-[#647876]">
        This is a historical reservation record. Its information is preserved
        for your reference.
      </div>
    </section>
  );
}

// ================= BOOKING HISTORY PAGE =================

export default function TeacherBookingHistory() {
  const { token } = useAuth();

  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [retry, setRetry] = useState(0);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [typeFilter, setTypeFilter] = useState("all");

  const [fromDate, setFromDate] = useState("");

  const [toDate, setToDate] = useState("");

  const [page, setPage] = useState(1);

  const [selectedBookingId, setSelectedBookingId] = useState(null);

  const [now, setNow] = useState(() => Date.now());

  // ================= RETRIEVE BOOKINGS =================

  useEffect(() => {
    const controller = new AbortController();

    async function loadBookings() {
      setLoading(true);
      setError("");

      try {
        const data = await getMyBookings(token, controller.signal);

        if (!controller.signal.aborted) {
          setBookings(data);
          setNow(Date.now());
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message);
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

  // Recalculate history classification as time passes.

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  // ================= HISTORICAL BOOKINGS =================

  const history = bookings.filter((booking) =>
    isHistoricalBooking(booking, now),
  );

  // ================= SUMMARY STATISTICS =================

  const completedCount = history.filter(
    (booking) => booking.status === "completed",
  ).length;

  const cancelledCount = history.filter(
    (booking) => booking.status === "cancelled",
  ).length;

  // ================= DATE VALIDATION =================

  const dateError =
    fromDate && toDate && fromDate > toDate
      ? "End date must not be before the start date."
      : "";

  // ================= FILTER BOOKINGS =================

  const filteredHistory = dateError
    ? []
    : history.filter((booking) => {
        const resourceText = (booking.items || [])
          .map(
            (item) =>
              `${item.resource_name || ""} ${
                item.resource_type || ""
              } ${item.location || ""}`,
          )
          .join(" ");

        const searchableText = `
          ${booking.id}
          ${booking.purpose || ""}
          ${booking.status}
          ${getStatusConfig(booking.status).label}
          ${resourceText}
          ${formatDate(booking.starts_at)}
        `.toLowerCase();

        const matchesSearch = searchableText.includes(
          search.trim().toLowerCase(),
        );

        const matchesStatus =
          statusFilter === "all" || booking.status === statusFilter;

        const matchesType =
          typeFilter === "all" ||
          (booking.items || []).some(
            (item) => item.resource_type === typeFilter,
          );

        const bookingDate = getCampusDate(booking.starts_at);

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

  // ================= SORTING =================

  const sortedHistory = [...filteredHistory].sort(
    (a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime(),
  );

  // ================= PAGINATION =================

  const totalPages = Math.max(1, Math.ceil(sortedHistory.length / PAGE_SIZE));

  const currentPage = Math.max(1, Math.min(page, totalPages));

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const visibleHistory = sortedHistory.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  const selectedBooking = visibleHistory.find(
    (booking) => String(booking.id) === String(selectedBookingId),
  );

  const availableStatuses = [
    ...new Set(history.map((booking) => booking.status)),
  ];

  // ================= EVENT HANDLERS =================

  function changeFilter(setValue, value) {
    setValue(value);
    setPage(1);
    setSelectedBookingId(null);
  }

  function changePage(value) {
    setPage(value);
    setSelectedBookingId(null);
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setTypeFilter("all");
    setFromDate("");
    setToDate("");
    setPage(1);
    setSelectedBookingId(null);
  }

  function refreshHistory() {
    resetFilters();

    setRetry((previous) => previous + 1);
  }

  function showDetails(bookingId) {
    setSelectedBookingId((previous) =>
      String(previous) === String(bookingId) ? null : bookingId,
    );
  }

  return (
    <TeacherLayout pageTitle="Booking history">
      {/* ================= PAGE HEADING ================= */}

      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-[#142b2d]">
            Booking history
          </h2>

          <p className="mt-3 text-sm text-[#647876]">
            Review past lab and equipment reservations and their recorded
            status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/teacher/bookings")}
          className={buttonClass}
        >
          ← My bookings
        </button>
      </section>

      {/* ================= SUMMARY CARDS ================= */}

      <section className="mt-7 grid gap-4 md:grid-cols-3">
        <SummaryCard
          label="Past bookings"
          value={loading || error ? "—" : history.length}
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
      </section>

      {/* ================= BOOKING HISTORY TABLE ================= */}

      <section className={`${cardClass} mt-6 overflow-hidden`}>
        {/* Table Heading */}

        <div className="flex flex-wrap items-start justify-between gap-4 p-6">
          <div>
            <h3 className="text-xl font-semibold">Past bookings</h3>

            <p className="mt-2 text-sm text-[#647876]">
              Most recent reservations first. Times shown in Dhaka time.
            </p>
          </div>

          <div className="flex w-full flex-wrap gap-3 lg:w-auto">
            {/* Search */}

            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#526e70]">
                <Icon name="search" size={17} />
              </span>

              <input
                type="search"
                aria-label="Search past bookings"
                placeholder="Search past bookings"
                value={search}
                onChange={(event) =>
                  changeFilter(setSearch, event.target.value)
                }
                className={`${inputClass} w-full bg-[#f4f7f6] pl-10`}
              />
            </div>

            {/* Status Filter */}

            <select
              aria-label="Filter booking status"
              value={statusFilter}
              onChange={(event) =>
                changeFilter(setStatusFilter, event.target.value)
              }
              className={inputClass}
            >
              <option value="all">All statuses</option>

              {availableStatuses.map((status) => (
                <option key={status} value={status}>
                  {getStatusConfig(status).label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* ================= ADDITIONAL FILTERS ================= */}

        <div className="border-t border-[#e4ebe8] px-6 py-4">
          <div className="flex flex-wrap items-end gap-3">
            {/* Resource Type */}

            <div>
              <label
                htmlFor="history-type"
                className="mb-2 block text-xs font-medium text-[#526e70]"
              >
                Resource type
              </label>

              <select
                id="history-type"
                value={typeFilter}
                onChange={(event) =>
                  changeFilter(setTypeFilter, event.target.value)
                }
                className={inputClass}
              >
                <option value="all">All resources</option>
                <option value="lab">Laboratories</option>
                <option value="equipment">Equipment</option>
              </select>
            </div>

            {/* From Date */}

            <div>
              <label
                htmlFor="history-from"
                className="mb-2 block text-xs font-medium text-[#526e70]"
              >
                From date
              </label>

              <input
                id="history-from"
                type="date"
                value={fromDate}
                onChange={(event) =>
                  changeFilter(setFromDate, event.target.value)
                }
                className={inputClass}
              />
            </div>

            {/* To Date */}

            <div>
              <label
                htmlFor="history-to"
                className="mb-2 block text-xs font-medium text-[#526e70]"
              >
                To date
              </label>

              <input
                id="history-to"
                type="date"
                value={toDate}
                onChange={(event) =>
                  changeFilter(setToDate, event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div className="flex flex-wrap gap-2 lg:ml-auto">
              <button
                type="button"
                onClick={resetFilters}
                className={buttonClass}
              >
                Reset filters
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={refreshHistory}
                className={buttonClass}
              >
                Refresh
              </button>
            </div>
          </div>

          {dateError && (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700"
            >
              {dateError}
            </p>
          )}
        </div>

        {/* ================= LOADING STATE ================= */}

        {loading && (
          <div
            role="status"
            className="flex flex-col items-center justify-center border-t border-[#dce5e2] p-14"
          >
            <div className="size-9 animate-spin rounded-full border-4 border-[#d5f3e7] border-t-[#0b766e]" />

            <p className="mt-4 text-sm text-[#647876]">
              Loading booking history...
            </p>
          </div>
        )}

        {/* ================= ERROR STATE ================= */}

        {!loading && error && (
          <div
            role="alert"
            className="m-6 rounded-lg border border-red-200 bg-red-50 p-5"
          >
            <p className="font-semibold text-red-700">
              Unable to load booking history
            </p>

            <p className="mt-2 text-sm text-red-600">{error}</p>

            <button
              type="button"
              onClick={refreshHistory}
              className={`${buttonClass} mt-4`}
            >
              Try again
            </button>
          </div>
        )}

        {/* ================= EMPTY STATE ================= */}

        {!loading && !error && !dateError && sortedHistory.length === 0 && (
          <div className="border-t border-[#dce5e2] p-14 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-xl bg-[#eaf3ef] text-[#0b766e]">
              <Icon name="clock" size={28} />
            </span>

            <h3 className="mt-5 text-lg font-semibold">
              {history.length === 0
                ? "No booking history yet"
                : "No matching bookings"}
            </h3>

            <p className="mt-3 text-sm text-[#647876]">
              {history.length === 0
                ? "Your past reservations will appear here."
                : "Try changing your search or filters."}
            </p>

            <button
              type="button"
              onClick={
                history.length === 0
                  ? () => navigate("/teacher/bookings")
                  : resetFilters
              }
              className={`${buttonClass} mt-5`}
            >
              {history.length === 0 ? "View my bookings" : "Reset filters"}
            </button>
          </div>
        )}

        {/* ================= RESERVATION TABLE ================= */}

        {!loading && !error && !dateError && visibleHistory.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left">
              <thead className="border-y border-[#dce5e2] bg-[#f4f7f6] text-xs font-semibold text-[#526e70]">
                <tr>
                  <th scope="col" className="px-6 py-3">
                    Resource
                  </th>

                  <th scope="col" className="px-4 py-3">
                    Date
                  </th>

                  <th scope="col" className="px-4 py-3">
                    Time
                  </th>

                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>

                  <th scope="col" className="px-6 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleHistory.map((booking) => (
                  <HistoryRow
                    key={booking.id}
                    booking={booking}
                    selected={String(selectedBookingId) === String(booking.id)}
                    onDetails={showDetails}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ================= PAGINATION ================= */}

        {!loading && !error && !dateError && (
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
            <p className="text-xs text-[#647876]">
              {sortedHistory.length === 0
                ? "Showing 0 past bookings"
                : `Showing ${startIndex + 1}–${
                    startIndex + visibleHistory.length
                  } of ${sortedHistory.length} past bookings`}
            </p>

            {totalPages > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => changePage(currentPage - 1)}
                  className={buttonClass}
                >
                  ‹ Previous
                </button>

                <span className="px-2 text-xs text-[#647876]">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => changePage(currentPage + 1)}
                  className={buttonClass}
                >
                  Next ›
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ================= EXPANDED DETAILS ================= */}

      {!loading && !error && selectedBooking && (
        <HistoryDetails
          booking={selectedBooking}
          onClose={() => setSelectedBookingId(null)}
        />
      )}
    </TeacherLayout>
  );
}
