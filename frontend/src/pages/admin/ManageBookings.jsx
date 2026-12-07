import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";

import AdminLayout from "../../layouts/AdminLayout";
import Icon from "../../components/Icon";
import useAuth from "../../hooks/useAuth";

import {
  getAdminBookings,
  approveBooking,
  rejectBooking,
} from "../../services/admin.service";

// ================= STYLES =================

const cardClass = "rounded-xl border border-[#dce5e2] bg-white";

const inputClass =
  "h-10 rounded-lg border border-[#dce5e2] bg-white px-3 text-xs text-[#526e70] outline-none focus:border-[#0b766e]";

const buttonClass =
  "rounded-md border border-[#dce5e2] bg-white px-3 py-2 text-xs font-semibold text-[#0b766e] hover:bg-[#eaf3ef] disabled:opacity-50";

const primaryClass =
  "rounded-lg bg-[#0b766e] px-4 py-3 text-sm font-semibold text-white hover:bg-[#095e58] disabled:cursor-not-allowed disabled:opacity-50";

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

  cancelled: {
    label: "Cancelled",
    style: "bg-[#eef0f1] text-[#526e70]",
  },

  rejected: {
    label: "Rejected",
    style: "bg-[#fbe8e8] text-[#a33a3a]",
  },

  completed: {
    label: "Completed",
    style: "bg-[#e2f2eb] text-[#21694f]",
  },

  checked_in: {
    label: "Checked in",
    style: "bg-[#dceef5] text-[#32657d]",
  },

  no_show: {
    label: "No-show",
    style: "bg-[#fbe8e8] text-[#a33a3a]",
  },
};

// ================= DATE HELPERS =================

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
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

  if (formatDate(booking.starts_at) !== formatDate(booking.ends_at)) {
    return `${start} – ${formatDate(booking.ends_at)}, ${end}`;
  }

  return `${start}–${end}`;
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

// ================= BOOKING QUEUE ROW =================

function BookingRow({ booking, selected, onSelect, disabled }) {
  const items = booking.items || [];

  const resource = items[0];

  return (
    <tr
      className={`border-b border-[#dce5e2] transition ${
        selected ? "bg-[#eaf6f1]" : "hover:bg-[#f4f7f6]"
      }`}
    >
      {/* Resource */}

      <td className="px-5 py-4">
        <p className="text-sm font-semibold">
          {resource?.resource_name || "Resource not specified"}

          {items.length > 1 && ` +${items.length - 1}`}
        </p>

        <p className="mt-1 text-xs text-[#647876]">
          {resource
            ? resource.resource_type === "lab"
              ? "Lab"
              : "Equipment"
            : "Resource"}

          {resource?.location ? ` · ${resource.location}` : ""}
        </p>
      </td>

      {/* Requested By */}

      <td className="px-3 py-4">
        <p className="text-sm font-medium">
          {booking.student?.full_name || "Unknown user"}
        </p>

        <p className="mt-1 text-xs text-[#647876]">
          {booking.student?.university_id || `User #${booking.user_id}`}
        </p>
      </td>

      {/* Date and Time */}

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

      <td className="px-5 py-4 text-right">
        <button
          type="button"
          disabled={disabled}
          aria-pressed={selected}
          onClick={() => onSelect(booking.id)}
          className={
            selected
              ? "whitespace-nowrap rounded-md bg-[#0b766e] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              : `${buttonClass} whitespace-nowrap`
          }
        >
          {booking.status === "pending" ? "Review" : "View"} ›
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

// ================= REVIEW REQUEST PANEL =================

function ReviewPanel({ booking, processing, onApprove, onReject }) {
  if (!booking) {
    return (
      <section className={`${cardClass} p-6 text-center`}>
        <div className="mx-auto flex size-14 items-center justify-center rounded-xl bg-[#eaf3ef] text-[#0b766e]">
          <Icon name="calendar" size={27} />
        </div>

        <h3 className="mt-4 text-lg font-semibold">Review request</h3>

        <p className="mt-3 text-sm text-[#647876]">
          Select a booking from the queue to view its details.
        </p>
      </section>
    );
  }

  const items = booking.items || [];

  const isPending = booking.status === "pending";

  const hasStarted = new Date(booking.starts_at).getTime() <= Date.now();

  const duration = Math.round(
    (new Date(booking.ends_at).getTime() -
      new Date(booking.starts_at).getTime()) /
      60000,
  );

  return (
    <section className={`${cardClass} p-5`}>
      {/* Panel Heading */}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Review request</h3>

          <p className="mt-1 text-xs text-[#647876]">Booking #{booking.id}</p>
        </div>

        <StatusBadge status={booking.status} />
      </div>

      {/* Reserved Resources */}

      <div className="mt-5 space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-3 rounded-lg bg-[#eaf3ef] p-3"
          >
            <span className="rounded-lg bg-white p-2.5 text-[#0b766e]">
              <Icon
                name={item.resource_type === "lab" ? "building" : "monitor"}
                size={20}
              />
            </span>

            <div className="min-w-0">
              <p className="text-sm font-semibold">{item.resource_name}</p>

              <p className="mt-1 text-xs text-[#647876]">
                {item.location || "Location not specified"}
              </p>
            </div>
          </div>
        ))}

        {items.length === 0 && (
          <p className="rounded-lg bg-[#f4f7f6] p-3 text-xs">
            No associated resources.
          </p>
        )}
      </div>

      {/* Reservation Information */}

      <div className="mt-5 space-y-4">
        <DetailField
          label="Requested by"
          value={booking.student?.full_name || "Unknown user"}
        />

        <DetailField
          label="University ID"
          value={booking.student?.university_id || "Not specified"}
        />

        <DetailField label="Date" value={formatDate(booking.starts_at)} />

        <DetailField
          label="Time"
          value={`${formatTimeRange(booking)} (Dhaka)`}
        />

        <DetailField label="Duration" value={`${duration} minutes`} />

        <DetailField label="Reservation" value="Whole resource" />
      </div>

      {/* Purpose */}

      <div className="mt-5 border-t border-[#dce5e2] pt-5">
        <h4 className="text-sm font-semibold">Purpose</h4>

        <p className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-[#dce5e2] bg-[#f4f7f6] p-3 text-sm leading-relaxed">
          {booking.purpose || "No purpose provided."}
        </p>
      </div>

      {/* ================= REVIEW ACTIONS ================= */}

      {isPending ? (
        <div className="mt-5 border-t border-[#dce5e2] pt-5">
          {hasStarted && (
            <p className="mb-4 rounded-lg bg-[#fcf2dc] p-3 text-xs text-[#946817]">
              This reservation has already started. It cannot be approved, but
              the pending request can still be declined.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={processing}
              onClick={() => onReject(booking)}
              className="rounded-lg border border-red-200 bg-white px-3 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Decline
            </button>

            <button
              type="button"
              disabled={processing || hasStarted || items.length === 0}
              onClick={() => onApprove(booking)}
              className={primaryClass}
            >
              {processing ? "Processing..." : "✓ Approve"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-lg bg-[#f4f7f6] p-4 text-xs leading-relaxed text-[#647876]">
          This booking is no longer pending review. Approval and rejection
          actions are unavailable.
        </div>
      )}
    </section>
  );
}

// ================= MANAGE BOOKINGS PAGE =================

export default function ManageBookings() {
  const { token } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("q") || "";
  const requestedBookingId = searchParams.get("booking_id");
  const requestedResourceId = searchParams.get("resource_id");

  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const [actionError, setActionError] = useState("");

  const [retry, setRetry] = useState(0);

  const [activeTab, setActiveTab] = useState(() =>
    searchParams.get("tab") === "pending" ? "pending" : "all",
  );

  const [typeFilter, setTypeFilter] = useState("all");

  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedId, setSelectedId] = useState(null);

  const [processing, setProcessing] = useState(false);

  const actionLock = useRef(false);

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

  const pendingCount = bookings.filter(
    (booking) => booking.status === "pending",
  ).length;

  const approvedCount = bookings.filter(
    (booking) => booking.status === "approved",
  ).length;

  const rejectedCount = bookings.filter(
    (booking) => booking.status === "rejected",
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => booking.status === "cancelled",
  ).length;

  // ================= FILTER BOOKINGS =================

  const filteredBookings = bookings.filter((booking) => {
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
        ${booking.student?.full_name || ""}
        ${booking.student?.university_id || ""}
        ${booking.student?.email || ""}
        ${booking.purpose || ""}
        ${resourceText}
        ${booking.status}
        ${statusConfig[booking.status]?.label || ""}
      `.toLowerCase();

    const matchesSearch = searchableText.includes(search.trim().toLowerCase());

    const matchesTab = activeTab === "all" || booking.status === "pending";

    const matchesType =
      typeFilter === "all" ||
      (booking.items || []).some((item) => item.resource_type === typeFilter);

    const matchesStatus =
      statusFilter === "all" || booking.status === statusFilter;
    const matchesBookingId =
      !requestedBookingId || String(booking.id) === requestedBookingId;

    const matchesResourceId =
      !requestedResourceId ||
      (booking.items || []).some(
        (item) => String(item.resource_id) === requestedResourceId,
      );

    return (
      matchesSearch &&
      matchesTab &&
      matchesType &&
      matchesStatus &&
      matchesBookingId &&
      matchesResourceId
    );
  });

  // Keep pending requests at the top.

  const sortedBookings = [...filteredBookings].sort((a, b) => {
    const priorityA = a.status === "pending" ? 0 : 1;

    const priorityB = b.status === "pending" ? 0 : 1;

    return (
      priorityA - priorityB ||
      new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
    );
  });

  const selectedBooking =
    sortedBookings.find(
      (booking) => String(booking.id) === String(selectedId),
    ) ||
    sortedBookings[0] ||
    null;

  // ================= SEARCH HANDLER =================

  function changeSearch(value, clearTab = false) {
    const params = new URLSearchParams(searchParams);

    params.delete("booking_id");
    params.delete("resource_id");

    if (clearTab) {
      params.delete("tab");
    }

    if (value) {
      params.set("q", value);
    } else {
      params.delete("q");
    }

    setSearchParams(params, {
      replace: true,
    });

    setSelectedId(null);
  }

  function changeTab(tab) {
    const params = new URLSearchParams(searchParams);

    params.delete("booking_id");

    if (tab === "pending") {
      params.set("tab", "pending");
    } else {
      params.delete("tab");
    }

    setSearchParams(params, {
      replace: true,
    });

    setActiveTab(tab);
    setStatusFilter("all");
    setSelectedId(null);
    setActionError("");
  }

  function resetFilters() {
    changeSearch("", true);

    setTypeFilter("all");
    setStatusFilter("all");
    setActiveTab("all");
    setSelectedId(null);
  }

  // ================= REVIEW BOOKING =================

  async function reviewBooking(booking, action) {
    if (!booking || booking.status !== "pending" || actionLock.current) {
      return;
    }

    if (
      action === "approve" &&
      new Date(booking.starts_at).getTime() <= Date.now()
    ) {
      setActionError(
        "This booking has already started and cannot be approved.",
      );

      return;
    }

    const confirmed = window.confirm(
      action === "approve"
        ? `Approve booking #${booking.id}?`
        : `Decline booking #${booking.id}? Its reserved time slot will be released.`,
    );

    if (!confirmed) return;

    actionLock.current = true;

    setProcessing(true);
    setActionError("");
    setNotice("");

    try {
      const updatedBooking =
        action === "approve"
          ? await approveBooking(token, booking.id)
          : await rejectBooking(token, booking.id);

      const expectedStatus = action === "approve" ? "approved" : "rejected";

      if (
        updatedBooking?.status !== expectedStatus ||
        String(updatedBooking.id) !== String(booking.id)
      ) {
        throw new Error(
          "Unable to verify the booking update. Refresh the queue.",
        );
      }

      // Update the booking list with the server response.

      setBookings((previous) =>
        previous.map((item) =>
          String(item.id) === String(booking.id) ? updatedBooking : item,
        ),
      );

      setNotice(`Booking #${booking.id} ${expectedStatus} successfully.`);

      // Show the updated request.

      setActiveTab("all");
      setStatusFilter("all");
      setSelectedId(booking.id);
      setSearchParams(
        (previous) => {
          const params = new URLSearchParams(previous);

          params.delete("tab");

          return params;
        },
        { replace: true },
      );

      // Retrieve the latest database records.

      setRetry((previous) => previous + 1);
    } catch (error) {
      setActionError(error.message || "Unable to update booking.");
    } finally {
      actionLock.current = false;
      setProcessing(false);
    }
  }

  // ================= PAGE CONTENT =================

  return (
    <AdminLayout pageTitle="Bookings">
      {/* ================= PAGE HEADING ================= */}

      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Bookings</h2>

          <p className="mt-2 text-sm text-[#647876]">
            Review student and teacher requests and manage lab and equipment
            reservations.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#dce5e2] bg-white px-4 py-3 text-sm font-semibold text-[#0b766e]">
          <Icon name="calendar" size={18} />
          All dates
        </div>
      </section>

      {/* ================= SUCCESS NOTICE ================= */}

      {notice && (
        <div
          role="status"
          className="mt-6 flex items-center justify-between gap-4 rounded-lg border border-[#b9ddd0] bg-[#e2f2eb] p-4 text-sm text-[#21694f]"
        >
          <span>{notice}</span>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            ×
          </button>
        </div>
      )}

      {/* ================= ACTION ERROR ================= */}

      {actionError && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <p>{actionError}</p>

          <button
            type="button"
            disabled={loading || processing}
            onClick={() => {
              setActionError("");
              setRetry((value) => value + 1);
            }}
            className="mt-3 font-semibold underline"
          >
            Refresh bookings
          </button>
        </div>
      )}

      {/* ================= SUMMARY CARDS ================= */}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard
          label="Total bookings"
          value={loading || error ? "—" : bookings.length}
          icon="calendar"
          style="bg-[#eaf3ef] text-[#0b766e]"
        />

        <SummaryCard
          label="Pending review"
          value={loading || error ? "—" : pendingCount}
          icon="clock"
          style="bg-[#fcf2dc] text-[#946817]"
        />

        <SummaryCard
          label="Confirmed"
          value={loading || error ? "—" : approvedCount}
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
          icon="calendar"
          style="bg-[#fbe8e8] text-[#a33a3a]"
        />
      </section>

      {/* ================= BOOKING WORKSPACE ================= */}

      <section className="mt-6 grid items-start gap-5 2xl:grid-cols-[minmax(0,2.15fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* ================= LEFT: BOOKING QUEUE ================= */}

        <article className={`${cardClass} min-w-0 overflow-hidden`}>
          {/* Queue Header */}

          <div className="flex flex-wrap items-start justify-between gap-4 p-5">
            <div>
              <h3 className="text-lg font-semibold">Booking queue</h3>

              <p className="mt-1 text-xs text-[#647876]">
                Lab and equipment requests
              </p>
              {requestedResourceId && (
                <div className="mt-3 flex items-center gap-3 text-xs">
                  <span className="text-[#0b766e]">
                    Filtered by resource #{requestedResourceId}
                  </span>

                  <button
                    type="button"
                    onClick={resetFilters}
                    className="font-semibold text-[#0b766e] underline"
                  >
                    Clear filter
                  </button>
                </div>
              )}
            </div>

            {/* Search and Resource Filter */}

            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#647876]">
                  <Icon name="search" size={15} />
                </span>

                <input
                  type="search"
                  aria-label="Search booking queue"
                  value={search}
                  onChange={(event) => changeSearch(event.target.value)}
                  placeholder="Search queue"
                  className={`${inputClass} w-40 bg-[#f4f7f6] pl-9`}
                />
              </div>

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
            </div>
          </div>

          {/* ================= BOOKING TABS ================= */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce5e2] px-5">
            <div className="flex items-center gap-5">
              <button
                type="button"
                aria-pressed={activeTab === "all"}
                onClick={() => changeTab("all")}
                className={`flex items-center gap-2 border-b-2 pb-3 text-xs font-semibold ${
                  activeTab === "all"
                    ? "border-[#0b766e] text-[#0b766e]"
                    : "border-transparent text-[#647876]"
                }`}
              >
                All bookings
                {!loading && !error && (
                  <span className="rounded-full bg-[#eaf3ef] px-2 py-0.5">
                    {bookings.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                aria-pressed={activeTab === "pending"}
                onClick={() => changeTab("pending")}
                className={`flex items-center gap-2 border-b-2 pb-3 text-xs font-semibold ${
                  activeTab === "pending"
                    ? "border-[#0b766e] text-[#0b766e]"
                    : "border-transparent text-[#647876]"
                }`}
              >
                Pending review
                {!loading && !error && (
                  <span className="rounded-full bg-[#eef0f1] px-2 py-0.5">
                    {pendingCount}
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              disabled={loading || processing}
              onClick={() => setRetry((previous) => previous + 1)}
              className="pb-3 text-xs font-semibold text-[#0b766e] hover:underline disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {/* Additional Status Filter */}

          {activeTab === "all" && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce5e2] px-5 py-3">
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

              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#0b766e] hover:underline"
              >
                Reset filters
              </button>
            </div>
          )}

          {/* ================= LOADING ================= */}

          {loading && (
            <div role="status" className="p-12 text-center">
              <div className="mx-auto size-9 animate-spin rounded-full border-4 border-[#d5f3e7] border-t-[#0b766e]" />

              <p className="mt-4 text-sm text-[#647876]">
                Loading booking requests...
              </p>
            </div>
          )}

          {/* ================= ERROR ================= */}

          {!loading && error && (
            <div
              role="alert"
              className="m-5 rounded-lg border border-red-200 bg-red-50 p-4"
            >
              <p className="text-sm font-semibold text-red-700">
                Unable to retrieve bookings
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

          {/* ================= EMPTY STATE ================= */}

          {!loading && !error && sortedBookings.length === 0 && (
            <div className="p-12 text-center">
              <span className="mx-auto flex size-12 items-center justify-center rounded-lg bg-[#eaf3ef] text-[#0b766e]">
                <Icon name="calendar" size={24} />
              </span>

              <h3 className="mt-4 font-semibold">
                {activeTab === "pending" && pendingCount === 0
                  ? "No pending requests"
                  : "No matching bookings"}
              </h3>

              <p className="mt-2 text-xs text-[#647876]">
                New requests will appear here. You can also reset your filters.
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

          {/* ================= BOOKING TABLE ================= */}

          {!loading && !error && sortedBookings.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead className="border-b border-[#dce5e2] bg-[#f4f7f6] text-xs text-[#526e70]">
                  <tr>
                    <th scope="col" className="px-5 py-3">
                      Resource
                    </th>

                    <th scope="col" className="px-3 py-3">
                      Requested by
                    </th>

                    <th scope="col" className="px-3 py-3">
                      Date and time
                    </th>

                    <th scope="col" className="px-3 py-3">
                      Status
                    </th>

                    <th scope="col" className="px-5 py-3 text-right">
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
                      disabled={processing}
                      onSelect={setSelectedId}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ================= QUEUE FOOTER ================= */}

          {!loading && !error && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-[#647876]">
              <span>
                Showing {sortedBookings.length} of {bookings.length} bookings
              </span>

              <span>Dhaka time (UTC+06:00)</span>
            </div>
          )}
        </article>

        {/* ================= RIGHT: REVIEW PANEL ================= */}

        <div className="min-w-0 xl:sticky xl:top-6">
          <ReviewPanel
            booking={loading || error ? null : selectedBooking}
            processing={processing}
            onApprove={(booking) => reviewBooking(booking, "approve")}
            onReject={(booking) => reviewBooking(booking, "reject")}
          />
        </div>
      </section>
    </AdminLayout>
  );
}
