import { Link } from "react-router";
import BookingQrCode from "../../components/BookingQrCode";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import TeacherLayout from "../../layouts/TeacherLayout";
import Icon from "../../components/Icon";
import useAuth from "../../hooks/useAuth";

import { getMyBookings, cancelBooking } from "../../services/booking.service";

// ================= STYLES =================

const cardClass = "rounded-xl border border-[#dce5e2] bg-white";

const primaryClass =
  "rounded-lg bg-[#0b766e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#095e58]";

const inputClass =
  "h-10 rounded-lg border border-[#dce5e2] bg-[#f4f7f6] px-4 text-sm text-[#526e70] outline-none focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]";

// ================= BOOKING STATUS =================

const statusConfig = {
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

  completed: {
    label: "Completed",
    style: "bg-[#eaf3ef] text-[#21694f]",
    icon: "check",
  },

  cancelled: {
    label: "Cancelled",
    style: "bg-[#eef0f1] text-[#647876]",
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

// ================= DATE HELPERS =================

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

function getDuration(booking) {
  return Math.round(
    (new Date(booking.ends_at).getTime() -
      new Date(booking.starts_at).getTime()) /
      60000,
  );
}

function isUpcoming(booking, now) {
  const activeStatuses = ["pending", "approved", "checked_in"];

  return (
    activeStatuses.includes(booking.status) &&
    new Date(booking.ends_at).getTime() > now
  );
}
// ================= CANCELLATION ELIGIBILITY =================

function canCancelBooking(booking) {
  return (
    ["pending", "approved"].includes(booking.status) &&
    new Date(booking.starts_at).getTime() > Date.now()
  );
}

// ================= SUMMARY CARD =================

function SummaryCard({ label, value, icon, iconStyle }) {
  return (
    <article className={`${cardClass} flex items-center gap-4 p-5`}>
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-lg ${iconStyle}`}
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
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium capitalize ${config.style}`}
    >
      <Icon name={config.icon} size={13} />

      {config.label}
    </span>
  );
}

// ================= BOOKING ROW =================

function BookingRow({ booking, selected, onDetails }) {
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

      <td className="px-4 py-5 text-sm">{formatDate(booking.starts_at)}</td>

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
          className="whitespace-nowrap rounded-md border border-[#dce5e2] bg-white px-4 py-2 text-xs font-semibold text-[#0b766e] transition hover:bg-[#eaf3ef]"
        >
          {selected ? "Hide details" : "View details →"}
        </button>
      </td>
    </tr>
  );
}

// ================= BOOKING DETAILS =================

function BookingDetails({ booking, onClose, onCancel, token }) {
  return (
    <section className={`${cardClass} mt-5 p-6`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold">Booking details</h3>

          <p className="mt-2 text-xs text-[#647876]">Reference #{booking.id}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-[#dce5e2] px-3 py-2 text-xs font-semibold text-[#526e70]"
        >
          Close
        </button>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs text-[#647876]">Booking date</p>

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

          <p className="mt-2 text-sm font-semibold">
            {getDuration(booking)} minutes
          </p>
        </div>

        <div>
          <p className="mb-2 text-xs text-[#647876]">Status</p>

          <StatusBadge status={booking.status} />
        </div>
      </div>

      <div className="mt-6 border-t border-[#dce5e2] pt-5">
        <h4 className="text-sm font-semibold">Reserved resources</h4>

        <div className="mt-3 space-y-3">
          {(booking.items || []).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg bg-[#f4f7f6] p-4"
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

      <div className="mt-6 border-t border-[#dce5e2] pt-5">
        <h4 className="text-sm font-semibold">Booking purpose</h4>

        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#526e70]">
          {booking.purpose || "No purpose provided."}
        </p>
      </div>

      <BookingQrCode booking={booking} token={token} />




      {["pending", "approved"].includes(booking.status) && new Date(booking.starts_at).getTime() > Date.now() && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#dce5e2] pt-5">
          <div>
            <h4 className="text-sm font-semibold">Need to change this reservation?</h4>
            <p className="mt-1 text-xs text-[#647876]">You can edit its resources, date, time or purpose before it starts.</p>
          </div>
          <Link to={`/teacher/bookings/${booking.id}/edit`} className="rounded-lg border border-[#0b766e] px-4 py-2.5 text-sm font-semibold text-[#0b766e] hover:bg-[#eaf3ef]">Edit booking</Link>
        </div>
      )}

      {booking.status === "pending" && (
        <div className="mt-5 rounded-lg bg-[#fcf2dc] p-4 text-xs leading-relaxed text-[#946817]">
          Your booking request is awaiting administrator approval.
        </div>
      )}
      {/* ================= CANCELLATION ACTION ================= */}

      {canCancelBooking(booking) && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#dce5e2] pt-5">
          <div>
            <h4 className="text-sm font-semibold">Need to cancel?</h4>

            <p className="mt-2 text-xs text-[#647876]">
              You can cancel this reservation before its start time.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onCancel(booking)}
            className="rounded-lg border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50"
          >
            Cancel booking
          </button>
        </div>
      )}
    </section>
  );
}

// ================= CANCELLATION DIALOG =================

function CancelBookingDialog({
  booking,
  cancelling,
  error,
  onClose,
  onConfirm,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cancel-dialog-title"
      aria-describedby="cancel-dialog-description"
      onCancel={(event) => {
        event.preventDefault();

        if (!cancelling) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-[#dce5e2] bg-white p-6 text-[#142b2d] shadow-2xl backdrop:bg-black/40"
    >
      {/* Warning Icon */}

      <div className="flex size-12 items-center justify-center rounded-full bg-[#fbe8e8] text-red-700">
        <Icon name="help" size={26} />
      </div>

      {/* Dialog Heading */}

      <h3 id="cancel-dialog-title" className="mt-5 text-xl font-semibold">
        Cancel this booking?
      </h3>

      <p
        id="cancel-dialog-description"
        className="mt-3 text-sm leading-relaxed text-[#647876]"
      >
        Your reservation will be cancelled and its reserved time slot will be
        released. This action cannot be undone.
      </p>

      {/* Booking Information */}

      <div className="mt-5 space-y-2 rounded-xl bg-[#f4f7f6] p-4">
        <p className="text-sm font-semibold">
          {(booking.items || []).map((item) => item.resource_name).join(", ") ||
            "Reserved resource"}
        </p>

        <p className="text-xs text-[#647876]">Booking #{booking.id}</p>

        <p className="text-xs text-[#647876]">
          {formatDate(booking.starts_at)}
        </p>

        <p className="text-xs text-[#647876]">
          {formatTimeRange(booking)} · Dhaka time
        </p>

        <StatusBadge status={booking.status} />
      </div>

      {/* Error Message */}

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      {/* Confirmation Buttons */}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          autoFocus
          disabled={cancelling}
          onClick={onClose}
          className="rounded-lg border border-[#dce5e2] bg-white px-4 py-3 text-sm font-semibold text-[#526e70] hover:bg-[#f4f7f6] disabled:opacity-50"
        >
          Keep booking
        </button>

        <button
          type="button"
          disabled={cancelling}
          onClick={onConfirm}
          className="rounded-lg bg-[#b83e3e] px-4 py-3 text-sm font-semibold text-white hover:bg-[#a32e2e] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {cancelling ? "Cancelling..." : "Cancel booking"}
        </button>
      </div>
    </dialog>
  );
}

// ================= MY BOOKINGS PAGE =================

export default function TeacherMyBookings() {
  const { token } = useAuth();

  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const [activeTab, setActiveTab] = useState("upcoming");

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedBookingId, setSelectedBookingId] = useState(null);
  // ================= CANCELLATION STATES =================

  const [cancelTarget, setCancelTarget] = useState(null);

  const [cancelling, setCancelling] = useState(false);

  const [cancelError, setCancelError] = useState("");

  const [cancellationNotice, setCancellationNotice] = useState("");

  const cancellationLock = useRef(false);

  // ================= FETCH BOOKINGS =================

  useEffect(() => {
    const controller = new AbortController();

    async function loadBookings() {
      setLoading(true);
      setError("");

      try {
        const data = await getMyBookings(token, controller.signal);

        if (!controller.signal.aborted) {
          setBookings(data);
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

  // ================= SUMMARY STATISTICS =================

  const now = Date.now();

  const upcomingBookings = bookings.filter((booking) =>
    isUpcoming(booking, now),
  );

  const pastBookings = bookings.filter((booking) => !isUpcoming(booking, now));

  const confirmedCount = upcomingBookings.filter(
    (booking) => booking.status === "approved",
  ).length;

  const pendingCount = upcomingBookings.filter(
    (booking) => booking.status === "pending",
  ).length;

  // ================= SELECT ACTIVE TAB =================

  const currentBookings =
    activeTab === "upcoming" ? upcomingBookings : pastBookings;

  // ================= SEARCH AND STATUS FILTER =================

  const filteredBookings = currentBookings.filter((booking) => {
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

    const matchesSearch = searchableText.includes(search.trim().toLowerCase());

    const matchesStatus =
      statusFilter === "all" || booking.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Upcoming bookings: nearest first.
  // Past bookings: newest first.

  const sortedBookings = [...filteredBookings].sort((a, b) => {
    const difference =
      new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();

    return activeTab === "upcoming" ? difference : -difference;
  });

  const selectedBooking = sortedBookings.find(
    (booking) => String(booking.id) === String(selectedBookingId),
  );

  const availableStatuses = [
    ...new Set(currentBookings.map((booking) => booking.status)),
  ];

  // ================= EVENT HANDLERS =================

  function changeTab(tab) {
    setActiveTab(tab);
    setStatusFilter("all");
    setSelectedBookingId(null);
  }

  function showDetails(bookingId) {
    setSelectedBookingId((previous) =>
      String(previous) === String(bookingId) ? null : bookingId,
    );
  }

  function refreshBookings() {
    setSelectedBookingId(null);
    setStatusFilter("all");
    setRetry((previous) => previous + 1);
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
    setSelectedBookingId(null);
  }

  // ================= OPEN CANCELLATION DIALOG =================

  function openCancelDialog(booking) {
    setCancelError("");
    setCancellationNotice("");

    if (!canCancelBooking(booking)) {
      setCancellationNotice(
        "This booking is no longer eligible for cancellation.",
      );

      return;
    }

    setCancelTarget(booking);
  }

  // ================= CLOSE CANCELLATION DIALOG =================

  function closeCancelDialog() {
    if (cancellationLock.current) return;

    setCancelTarget(null);
    setCancelError("");
  }

  // ================= CONFIRM CANCELLATION =================

  async function confirmCancellation() {
    if (!cancelTarget || cancellationLock.current) {
      return;
    }

    if (!canCancelBooking(cancelTarget)) {
      setCancelError("This booking can no longer be cancelled.");

      return;
    }

    cancellationLock.current = true;

    setCancelling(true);
    setCancelError("");

    try {
      const cancelledBooking = await cancelBooking(token, cancelTarget.id);

      if (cancelledBooking?.status !== "cancelled") {
        throw new Error(
          "Unable to verify cancellation. Close this dialog and refresh your bookings.",
        );
      }

      // Update the cancelled booking in the current list.

      setBookings((previous) =>
        previous.map((booking) =>
          String(booking.id) === String(cancelTarget.id)
            ? {
                ...booking,
                ...cancelledBooking,
                items: (booking.items || []).map((item) => ({
                  ...item,
                  status: "cancelled",
                })),
              }
            : booking,
        ),
      );

      setCancellationNotice(
        `Booking #${cancelTarget.id} cancelled successfully.`,
      );

      // Close the confirmation and details sections.

      setCancelTarget(null);
      setSelectedBookingId(null);

      // Show the cancelled booking in Past bookings.

      setActiveTab("past");
      setSearch("");
      setStatusFilter("all");

      // Retrieve updated records from PostgreSQL.

      setRetry((previous) => previous + 1);
    } catch (error) {
      setCancelError(error.message || "Unable to cancel booking.");
    } finally {
      cancellationLock.current = false;
      setCancelling(false);
    }
  }

  return (
    <TeacherLayout pageTitle="My bookings">
      {/* ================= PAGE HEADING ================= */}

      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">My bookings</h2>

          <p className="mt-3 text-sm text-[#647876]">
            View and manage your campus lab and equipment reservations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/teacher/bookings/new?from=my-bookings")}
          className={`${primaryClass} flex items-center gap-2`}
        >
          <Icon name="plus" size={19} />
          New booking
        </button>
      </section>
      {/* ================= CANCELLATION NOTICE ================= */}

      {cancellationNotice && (
        <div
          role="status"
          className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-[#b9ddd0] bg-[#e2f2eb] p-4 text-sm text-[#21694f]"
        >
          <p>{cancellationNotice}</p>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setCancellationNotice("")}
            className="shrink-0 text-xl"
          >
            ×
          </button>
        </div>
      )}

      {/* ================= SUMMARY CARDS ================= */}

      <section className="mt-7 grid gap-4 md:grid-cols-3">
        <SummaryCard
          label="Upcoming"
          value={loading || error ? "—" : upcomingBookings.length}
          icon="calendar"
          iconStyle="bg-[#eaf3ef] text-[#0b766e]"
        />

        <SummaryCard
          label="Confirmed"
          value={loading || error ? "—" : confirmedCount}
          icon="check"
          iconStyle="bg-[#e2f2eb] text-[#21694f]"
        />

        <SummaryCard
          label="Pending review"
          value={loading || error ? "—" : pendingCount}
          icon="clock"
          iconStyle="bg-[#fcf2dc] text-[#946817]"
        />
      </section>

      {/* ================= RESERVATIONS ================= */}

      <section className={`${cardClass} mt-6 overflow-hidden`}>
        {/* Table Heading */}

        <div className="flex flex-wrap items-start justify-between gap-4 p-6">
          <div>
            <h3 className="text-xl font-semibold">Reservations</h3>

            <p className="mt-2 text-sm text-[#647876]">
              Track the status of your booking requests.
            </p>
          </div>

          {/* Search and Status Filter */}

          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#526e70]">
                <Icon name="search" size={17} />
              </span>

              <input
                type="search"
                aria-label="Search bookings"
                placeholder="Search bookings"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setSelectedBookingId(null);
                }}
                className={`${inputClass} w-full pl-10`}
              />
            </div>

            <select
              aria-label="Filter booking status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setSelectedBookingId(null);
              }}
              className={`${inputClass} bg-white`}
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

        {/* Upcoming and Past Tabs */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#dce5e2] px-6">
          <div className="flex items-center gap-6">
            <button
              type="button"
              aria-pressed={activeTab === "upcoming"}
              onClick={() => changeTab("upcoming")}
              className={`flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition ${
                activeTab === "upcoming"
                  ? "border-[#0b766e] text-[#0b766e]"
                  : "border-transparent text-[#647876]"
              }`}
            >
              Upcoming
              {!loading && !error && (
                <span className="rounded-full bg-[#eaf3ef] px-2 py-0.5 text-xs text-[#0b766e]">
                  {upcomingBookings.length}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-pressed={activeTab === "past"}
              onClick={() => changeTab("past")}
              className={`border-b-2 pb-3 text-sm font-medium transition ${
                activeTab === "past"
                  ? "border-[#0b766e] text-[#0b766e]"
                  : "border-transparent text-[#647876]"
              }`}
            >
              Past bookings
            </button>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={refreshBookings}
            className="pb-3 text-xs font-semibold text-[#0b766e] hover:underline disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {/* ================= LOADING ================= */}

        {loading && (
          <div
            role="status"
            className="flex flex-col items-center justify-center p-14"
          >
            <div className="size-9 animate-spin rounded-full border-4 border-[#d5f3e7] border-t-[#0b766e]" />

            <p className="mt-4 text-sm text-[#647876]">
              Loading your bookings...
            </p>
          </div>
        )}

        {/* ================= ERROR ================= */}

        {!loading && error && (
          <div
            role="alert"
            className="m-6 rounded-lg border border-red-200 bg-red-50 p-5"
          >
            <p className="font-semibold text-red-700">
              Unable to retrieve bookings
            </p>

            <p className="mt-2 text-sm text-red-600">{error}</p>

            <button
              type="button"
              onClick={refreshBookings}
              className={`${primaryClass} mt-4`}
            >
              Try again
            </button>
          </div>
        )}

        {/* ================= EMPTY STATE ================= */}

        {!loading && !error && sortedBookings.length === 0 && (
          <div className="p-14 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-xl bg-[#eaf3ef] text-[#0b766e]">
              <Icon name="calendar" size={28} />
            </span>

            <h3 className="mt-5 text-lg font-semibold">
              {search.trim() || statusFilter !== "all"
                ? "No matching bookings"
                : activeTab === "upcoming"
                  ? "No upcoming bookings"
                  : "No past bookings"}
            </h3>

            <p className="mt-3 text-sm text-[#647876]">
              {search.trim() || statusFilter !== "all"
                ? "Try another search or reset your filters."
                : "Your reservations will appear here."}
            </p>

            {search.trim() || statusFilter !== "all" ? (
              <button
                type="button"
                onClick={resetFilters}
                className={`${primaryClass} mt-5`}
              >
                Reset filters
              </button>
            ) : activeTab === "upcoming" ? (
              <button
                type="button"
                onClick={() =>
                  navigate("/teacher/bookings/new?from=my-bookings")
                }
                className={`${primaryClass} mt-5`}
              >
                New booking →
              </button>
            ) : null}
          </div>
        )}

        {/* ================= BOOKING TABLE ================= */}

        {!loading && !error && sortedBookings.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left">
              <thead className="border-b border-[#dce5e2] bg-[#f4f7f6] text-xs font-semibold text-[#526e70]">
                <tr>
                  <th scope="col" className="px-6 py-3">
                    Resource
                  </th>

                  <th scope="col" className="px-4 py-3">
                    Date
                  </th>

                  <th scope="col" className="px-4 py-3">
                    Time (Dhaka)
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
                {sortedBookings.map((booking) => (
                  <BookingRow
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

        {/* ================= TABLE FOOTER ================= */}

        {!loading && !error && (
          <div className="px-6 py-4 text-xs text-[#647876]">
            Showing {sortedBookings.length}{" "}
            {activeTab === "upcoming" ? "upcoming" : "past"}{" "}
            {sortedBookings.length === 1 ? "booking" : "bookings"}
          </div>
        )}
      </section>

      {/* ================= EXPANDED BOOKING DETAILS ================= */}

      {!loading && !error && selectedBooking && (
        <BookingDetails
          booking={selectedBooking}
          token={token}
          onClose={() => setSelectedBookingId(null)}
          onCancel={openCancelDialog}
        />
      )}

      {/* ================= APPROVAL INFORMATION ================= */}

      <section className="mt-5 flex items-start gap-3 rounded-xl bg-[#eaf3ef] p-5">
        <span className="mt-0.5 text-[#0b766e]">
          <Icon name="help" size={19} />
        </span>

        <div>
          <h3 className="text-sm font-semibold">How booking approval works</h3>

          <p className="mt-2 text-xs leading-relaxed text-[#526e70]">
            Pending requests are not confirmed until the lab team approves them.
          </p>
        </div>
      </section>
      {/* ================= CANCELLATION CONFIRMATION ================= */}

      {cancelTarget && (
        <CancelBookingDialog
          booking={cancelTarget}
          cancelling={cancelling}
          error={cancelError}
          onClose={closeCancelDialog}
          onConfirm={confirmCancellation}
        />
      )}
    </TeacherLayout>
  );
}
