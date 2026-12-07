import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router";

import StudentLayout from "../layouts/StudentLayout";
import Icon from "../components/Icon";
import useAuth from "../hooks/useAuth";

import {
  getResources,
  getResourceAvailability,
} from "../services/resource.service";

// ================= CONFIGURATION =================

const PAGE_SIZE = 6;

const cardClass = "rounded-xl border border-[#dce5e2] bg-white";

const inputClass =
  "h-11 w-full min-w-0 rounded-lg border border-[#b1c5bf] bg-white px-4 text-sm text-[#526e70] outline-none transition focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]";

const actionClass =
  "rounded-md bg-[#0b766e] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#095e58] disabled:cursor-not-allowed disabled:opacity-50";

// ================= STATUS CONFIGURATION =================

const statusConfig = {
  available: {
    label: "Available",
    style: "bg-[#e2f2eb] text-[#21694f]",
    detail: "Available for the selected time",
  },

  booked: {
    label: "Booked",
    style: "bg-[#fcf2dc] text-[#946817]",
    detail: "Conflicting reservation exists",
  },

  maintenance: {
    label: "Maintenance",
    style: "bg-[#eef0f1] text-[#526e70]",
    detail: "Maintenance during selected time",
  },

  inactive: {
    label: "Inactive",
    style: "bg-[#fbe8e8] text-[#a33a3a]",
    detail: "Resource is currently inactive",
  },

  checking: {
    label: "Checking...",
    style: "bg-[#eaf3ef] text-[#526e70]",
    detail: "Checking availability",
  },

  unknown: {
    label: "Not checked",
    style: "bg-[#f1f6f4] text-[#526e70]",
    detail: "Select a date and time",
  },

  error: {
    label: "Check failed",
    style: "bg-[#fbe8e8] text-[#a33a3a]",
    detail: "Unable to verify availability",
  },
};

function getStatus(result, checking) {
  if (checking) return "checking";

  if (!result) return "unknown";

  if (result.error) return "error";

  if (result.available === true) return "available";

  switch (result.reason) {
    case "booking_conflict":
      return "booked";

    case "maintenance_conflict":
      return "maintenance";

    case "inactive_resource":
      return "inactive";

    default:
      return "error";
  }
}

// ================= EQUIPMENT TABLE ROW =================

function EquipmentRow({ item, status, onAvailability }) {
  const config = statusConfig[status];

  return (
    <tr className="border-b border-[#e4ebe8] transition last:border-b-0 hover:bg-[#f4f8f6]">
      {/* Equipment Information */}

      <td className="px-5 py-4">
        <p className="text-sm font-semibold text-[#142b2d]">{item.name}</p>

        <p className="mt-2 max-w-[260px] text-xs leading-relaxed text-[#647876]">
          {item.description || "No description available"}
        </p>
      </td>

      {/* Collection Location */}

      <td className="px-4 py-4">
        <p className="text-sm font-medium text-[#142b2d]">
          {item.location || "Not specified"}
        </p>

        <p className="mt-2 text-xs text-[#647876]">Resource location</p>
      </td>

      {/* Resource Availability */}

      <td className="px-4 py-4">
        <p
          className={`text-sm font-semibold ${
            status === "available" ? "text-[#21694f]" : "text-[#526e70]"
          }`}
        >
          {status === "available"
            ? "Available"
            : status === "booked" ||
                status === "maintenance" ||
                status === "inactive"
              ? "Unavailable"
              : config.label}
        </p>

        <p className="mt-2 text-xs text-[#647876]">
          {item.capacity != null
            ? `Recorded capacity: ${item.capacity}`
            : "Individual stock not tracked"}
        </p>
      </td>

      {/* Loan Period */}

      <td className="px-4 py-4">
        <p className="text-xs text-[#647876]">Not configured</p>
      </td>

      {/* Status Badge */}

      <td className="px-4 py-4">
        <span
          className={`inline-flex min-w-[110px] justify-center rounded-full px-4 py-1.5 text-xs font-medium ${config.style}`}
        >
          {config.label}
        </span>
      </td>

      {/* Action Button */}

      <td className="px-5 py-4">
        <button
          type="button"
          disabled={status === "checking"}
          onClick={() => onAvailability(item, status)}
          className={`${actionClass} w-full whitespace-nowrap`}
        >
          {status === "available"
            ? "Reserve →"
            : status === "booked" ||
                status === "maintenance" ||
                status === "inactive"
              ? "View details →"
              : "View availability →"}
        </button>
      </td>
    </tr>
  );
}

// ================= EQUIPMENT PAGE =================

export default function Equipment() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("q") || "";

  const [equipment, setEquipment] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [sortBy, setSortBy] = useState("name");
  const [location, setLocation] = useState("");

  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [availabilitySnapshot, setAvailabilitySnapshot] = useState(null);

  const [resourceRetry, setResourceRetry] = useState(0);

  const [availabilityRetry, setAvailabilityRetry] = useState(0);

  // ================= FETCH EQUIPMENT =================

  useEffect(() => {
    const controller = new AbortController();

    async function loadEquipment() {
      setLoading(true);
      setError("");
      setAvailabilitySnapshot(null);

      try {
        const resources = await getResources(
          token,
          "equipment",
          controller.signal,
        );

        if (!Array.isArray(resources)) {
          throw new Error("Invalid equipment response");
        }

        if (!controller.signal.aborted) {
          setEquipment(resources);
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

    loadEquipment();

    return () => controller.abort();
  }, [token, resourceRetry]);

  // ================= DATE AND TIME VALIDATION =================

  const hasCompleteSlot = Boolean(date && startTime && endTime);

  // All selected times use Bangladesh campus time.

  const startsAt = hasCompleteSlot ? `${date}T${startTime}:00+06:00` : "";

  const endsAt = hasCompleteSlot ? `${date}T${endTime}:00+06:00` : "";

  const validSlot =
    hasCompleteSlot &&
    Number.isFinite(Date.parse(startsAt)) &&
    Number.isFinite(Date.parse(endsAt)) &&
    Date.parse(endsAt) > Date.parse(startsAt);

  const slotError =
    hasCompleteSlot && !validSlot ? "End time must be after start time." : "";

  const canCheck = validSlot && !loading && !error && equipment.length > 0;

  // ================= AVAILABILITY SNAPSHOT =================

  const availabilityKey = JSON.stringify([
    startsAt,
    endsAt,
    equipment.map((item) => item.id),
    availabilityRetry,
  ]);

  const availabilityReady =
    canCheck &&
    availabilitySnapshot?.key === availabilityKey &&
    availabilitySnapshot?.token === token;

  const checking = canCheck && !availabilityReady;

  const availabilityResults = availabilityReady
    ? availabilitySnapshot.results
    : {};

  // ================= FETCH LIVE AVAILABILITY =================

  useEffect(() => {
    if (!canCheck) return;

    const controller = new AbortController();

    async function loadAvailability() {
      const results = await Promise.allSettled(
        equipment.map((item) =>
          getResourceAvailability(
            token,
            item.id,
            startsAt,
            endsAt,
            controller.signal,
          ),
        ),
      );

      if (controller.signal.aborted) return;

      const availability = {};

      results.forEach((result, index) => {
        const resourceId = equipment[index].id;

        if (result.status === "fulfilled") {
          availability[resourceId] = result.value;
        } else {
          availability[resourceId] = {
            error: true,
          };
        }
      });

      setAvailabilitySnapshot({
        key: availabilityKey,
        token,
        results: availability,
      });
    }

    loadAvailability();

    return () => controller.abort();
  }, [token, equipment, startsAt, endsAt, canCheck, availabilityKey]);

  // ================= EQUIPMENT WITH REAL STATUS =================

  const equipmentWithStatus = equipment.map((item) => ({
    ...item,

    availabilityStatus: getStatus(availabilityResults[item.id], checking),
  }));

  // ================= STATUS COUNTS =================

  const counts = {
    all: equipmentWithStatus.length,

    available: equipmentWithStatus.filter(
      (item) => item.availabilityStatus === "available",
    ).length,

    booked: equipmentWithStatus.filter(
      (item) => item.availabilityStatus === "booked",
    ).length,

    maintenance: equipmentWithStatus.filter(
      (item) => item.availabilityStatus === "maintenance",
    ).length,
  };

  const hasAvailabilityErrors =
    availabilityReady &&
    equipmentWithStatus.some((item) => item.availabilityStatus === "error");

  // ================= LOCATION OPTIONS =================

  const locations = [
    ...new Set(equipment.map((item) => item.location).filter(Boolean)),
  ].sort();

  // ================= FILTER EQUIPMENT =================

  const filteredEquipment = equipmentWithStatus.filter((item) => {
    const searchableText = `
        ${item.name}
        ${item.description || ""}
        ${item.location || ""}
      `.toLowerCase();

    const matchesSearch = searchableText.includes(search.trim().toLowerCase());

    const matchesLocation = !location || item.location === location;

    const matchesStatus =
      !availabilityReady ||
      statusFilter === "all" ||
      item.availabilityStatus === statusFilter;

    return matchesSearch && matchesLocation && matchesStatus;
  });

  // ================= SORTING =================

  const statusOrder = {
    available: 0,
    booked: 1,
    maintenance: 2,
    inactive: 3,
    error: 4,
    checking: 5,
    unknown: 6,
  };

  const sortedEquipment = [...filteredEquipment].sort((a, b) => {
    if (sortBy === "capacity") {
      return (b.capacity ?? -1) - (a.capacity ?? -1);
    }

    if (sortBy === "name-desc") {
      return b.name.localeCompare(a.name);
    }

    if (sortBy === "availability") {
      return (
        statusOrder[a.availabilityStatus] - statusOrder[b.availabilityStatus] ||
        a.name.localeCompare(b.name)
      );
    }

    return a.name.localeCompare(b.name);
  });

  // ================= PAGINATION =================

  const totalPages = Math.max(1, Math.ceil(sortedEquipment.length / PAGE_SIZE));

  const requestedPage = Number.parseInt(searchParams.get("page"), 10) || 1;

  const currentPage = Math.max(1, Math.min(requestedPage, totalPages));

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const visibleEquipment = sortedEquipment.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  function changePage(pageNumber) {
    const params = new URLSearchParams(searchParams);

    if (pageNumber === 1) {
      params.delete("page");
    } else {
      params.set("page", String(pageNumber));
    }

    setSearchParams(params);
  }

  // ================= EVENT HANDLERS =================

  function handleSearch(value) {
    const params = new URLSearchParams(searchParams);

    if (value) {
      params.set("q", value);
    } else {
      params.delete("q");
    }

    params.delete("page");

    setSearchParams(params, { replace: true });
  }

  function changeSlot(setValue, value) {
    setValue(value);
    setAvailabilitySnapshot(null);
    setStatusFilter("all");
    setNotice("");

    changePage(1);
  }

  function handleStatusFilter(status) {
    setStatusFilter(status);
    changePage(1);
  }

  function refreshAvailability() {
    setAvailabilitySnapshot(null);
    setAvailabilityRetry((previous) => previous + 1);
    setNotice("");
  }

  function resetFilters() {
    setSearchParams({});

    setDate("");
    setStartTime("");
    setEndTime("");
    setLocation("");

    setSortBy("name");
    setStatusFilter("all");
    setAvailabilitySnapshot(null);
    setNotice("");
  }

  function showNotice(message) {
    setNotice(message);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function showAvailability(item, status) {
    if (!validSlot) {
      showNotice("Please select a valid date, start time and end time first.");

      document.getElementById("equipment-date")?.focus();
    } else if (status === "available") {
      const params = new URLSearchParams({
        type: "equipment",
        resource_id: String(item.id),
        date,
        start: startTime,
        end: endTime,
        from: "equipment",
      });

      navigate(`/student/bookings/new?${params.toString()}`);
    } else {
      showNotice(`${item.name}: ${statusConfig[status].detail}.`);
    }
  }

  const filters = [
    { key: "all", label: "All equipment" },
    { key: "available", label: "Available" },
    { key: "booked", label: "Booked" },
    { key: "maintenance", label: "Maintenance" },
  ];

  return (
    <StudentLayout pageTitle="Equipment">
      {/* ================= PAGE HEADING ================= */}

      <section className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-[#142b2d]">
            The right tools for your next idea
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-[#526e70]">
            Discover shared equipment, check availability, and find what you
            need for your project.
          </p>
        </div>

        <div className="hidden text-right text-xs text-[#526e70] sm:block">
          <p className="text-[10px] font-semibold">FALL 2026</p>

          <p className="mt-3">East West University</p>
        </div>
      </section>

      {/* ================= EQUIPMENT LOAN BANNER ================= */}

      <section className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#eaf3ef] p-5">
        <div className="flex items-center gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#d9ebe4] text-[#0b766e]">
            <Icon name="clock" size={21} />
          </span>

          <div>
            <h3 className="text-sm font-semibold">Your equipment loans</h3>

            <p className="mt-2 text-xs text-[#526e70]">
              Active loans and return deadlines will appear here.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            showNotice(
              "Your equipment loans will be available when the borrowing system is implemented.",
            )
          }
          className="text-sm font-semibold text-[#0b766e] hover:underline"
        >
          View my loans →
        </button>
      </section>

      {/* ================= INFORMATION NOTICE ================= */}

      {notice && (
        <div
          role="status"
          className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-[#b9ddd0] bg-[#e2f2eb] p-4 text-sm text-[#21694f]"
        >
          <p>{notice}</p>

          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => setNotice("")}
            className="shrink-0 text-xl"
          >
            ×
          </button>
        </div>
      )}

      {/* ================= FILTER PANEL ================= */}

      <section className={`${cardClass} mt-6 p-5`}>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-[1.5fr_1fr_1fr_0.8fr_0.8fr]">
          {/* Equipment Search */}

          <div className="min-w-0">
            <label
              htmlFor="equipment-search"
              className="mb-2 block text-xs font-medium text-[#526e70]"
            >
              Search equipment
            </label>

            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#526e70]">
                <Icon name="search" size={18} />
              </span>

              <input
                id="equipment-search"
                type="search"
                placeholder="Equipment name or model"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                className={`${inputClass} pl-11`}
              />
            </div>
          </div>

          {/* Location Filter */}

          <div className="min-w-0">
            <label
              htmlFor="equipment-location"
              className="mb-2 block text-xs font-medium text-[#526e70]"
            >
              Collection location
            </label>

            <select
              id="equipment-location"
              value={location}
              onChange={(event) => {
                setLocation(event.target.value);
                changePage(1);
              }}
              className={inputClass}
            >
              <option value="">All locations</option>

              {locations.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* Date */}

          <div className="min-w-0">
            <label
              htmlFor="equipment-date"
              className="mb-2 block text-xs font-medium text-[#526e70]"
            >
              Booking date
            </label>

            <input
              id="equipment-date"
              type="date"
              value={date}
              onChange={(event) => changeSlot(setDate, event.target.value)}
              className={inputClass}
            />
          </div>

          {/* Start Time */}

          <div className="min-w-0">
            <label
              htmlFor="equipment-start"
              className="mb-2 block text-xs font-medium text-[#526e70]"
            >
              Start time
            </label>

            <input
              id="equipment-start"
              type="time"
              value={startTime}
              onChange={(event) => changeSlot(setStartTime, event.target.value)}
              className={inputClass}
            />
          </div>

          {/* End Time */}

          <div className="min-w-0">
            <label
              htmlFor="equipment-end"
              className="mb-2 block text-xs font-medium text-[#526e70]"
            >
              End time
            </label>

            <input
              id="equipment-end"
              type="time"
              value={endTime}
              onChange={(event) => changeSlot(setEndTime, event.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {/* Date and Time Information */}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#647876]">
            {checking
              ? "Checking equipment availability..."
              : validSlot
                ? "Availability is shown for your selected time slot."
                : "Select a date, start time and end time to check availability."}
          </p>

          <span className="text-[11px] text-[#647876]">
            Bangladesh time (UTC+6)
          </span>
        </div>

        {slotError && (
          <p
            role="alert"
            className="mt-3 rounded-md bg-red-50 px-4 py-3 text-xs text-red-700"
          >
            {slotError}
          </p>
        )}

        {/* ================= STATUS FILTERS ================= */}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {filters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                disabled={filter.key !== "all" && !availabilityReady}
                aria-pressed={statusFilter === filter.key}
                onClick={() => handleStatusFilter(filter.key)}
                className={`rounded-md px-5 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  statusFilter === filter.key
                    ? "bg-[#102c2e] text-white"
                    : "bg-[#f1f6f4] text-[#526e70] hover:bg-[#e2f2eb]"
                }`}
              >
                {filter.label}&nbsp;
                {loading ||
                error ||
                (filter.key !== "all" && !availabilityReady)
                  ? "—"
                  : counts[filter.key]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              disabled={!canCheck || checking}
              onClick={refreshAvailability}
              className="text-xs font-semibold text-[#0b766e] hover:underline disabled:cursor-not-allowed disabled:opacity-40"
            >
              Refresh availability
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#0b766e] hover:underline"
            >
              Reset filters
            </button>
          </div>
        </div>

        <p className="mt-4 text-[11px] text-[#647876]">
          Availability is checked per resource. Individual stock quantities,
          categories and loan periods are not configured yet.
        </p>
      </section>

      {/* ================= AVAILABILITY ERROR ================= */}

      {hasAvailabilityErrors && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700"
        >
          <p>
            Some availability checks failed. Failed checks are excluded from the
            status counts.
          </p>

          <button
            type="button"
            onClick={refreshAvailability}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* ================= RESULTS AND SORTING ================= */}

      <section className="mb-4 mt-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#142b2d]">
            {loading
              ? "Loading equipment..."
              : error
                ? "Equipment unavailable"
                : sortedEquipment.length > 0
                  ? `Showing ${startIndex + 1}–${startIndex + visibleEquipment.length} of ${sortedEquipment.length} equipment records`
                  : "Showing 0 equipment records"}
          </p>

          <p className="mt-2 text-[11px] text-[#647876]">
            {validSlot
              ? `Selected slot: ${date} · ${startTime}–${endTime}`
              : "Equipment catalogue from the campus database"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="equipment-sort" className="text-xs text-[#647876]">
            Sort by
          </label>

          <select
            id="equipment-sort"
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              changePage(1);
            }}
            className="h-11 rounded-lg border border-[#dce5e2] bg-white px-4 text-sm outline-none focus:border-[#0b766e]"
          >
            <option value="name">Name (A–Z)</option>

            <option value="name-desc">Name (Z–A)</option>

            <option value="capacity">Highest recorded capacity</option>

            <option value="availability" disabled={!availabilityReady}>
              Availability
            </option>
          </select>
        </div>
      </section>

      {/* ================= LOADING STATE ================= */}

      {loading && (
        <div
          role="status"
          className={`${cardClass} flex flex-col items-center justify-center p-16`}
        >
          <div className="size-9 animate-spin rounded-full border-4 border-[#d5f3e7] border-t-[#0b766e]" />

          <p className="mt-5 text-sm text-[#526e70]">
            Loading equipment from the database...
          </p>
        </div>
      )}

      {/* ================= ERROR STATE ================= */}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-6"
        >
          <h3 className="font-semibold text-red-700">
            Unable to load equipment
          </h3>

          <p className="mt-3 text-sm text-red-600">{error}</p>

          <button
            type="button"
            onClick={() => setResourceRetry((previous) => previous + 1)}
            className={`mt-5 ${actionClass}`}
          >
            Try again
          </button>
        </div>
      )}

      {/* ================= EMPTY STATE ================= */}

      {!loading && !error && visibleEquipment.length === 0 && (
        <div className={`${cardClass} p-16 text-center`}>
          <div className="mx-auto flex size-14 items-center justify-center rounded-xl bg-[#eaf3ef] text-[#0b766e]">
            <Icon name="search" size={28} />
          </div>

          <h3 className="mt-5 text-xl font-semibold">No equipment found</h3>

          <p className="mt-3 text-sm text-[#647876]">
            Try another search or reset your filters.
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className={`mt-6 ${actionClass}`}
          >
            Reset filters
          </button>
        </div>
      )}

      {/* ================= EQUIPMENT TABLE ================= */}

      {!loading && !error && visibleEquipment.length > 0 && (
        <section
          aria-busy={checking}
          className={`${cardClass} overflow-hidden`}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="bg-[#edf3f1] text-[10px] font-semibold text-[#526e70]">
                <tr>
                  <th scope="col" className="px-5 py-4">
                    EQUIPMENT
                  </th>

                  <th scope="col" className="px-4 py-4">
                    COLLECTION LOCATION
                  </th>

                  <th scope="col" className="px-4 py-4">
                    AVAILABILITY
                  </th>

                  <th scope="col" className="px-4 py-4">
                    LOAN PERIOD
                  </th>

                  <th scope="col" className="px-4 py-4">
                    STATUS
                  </th>

                  <th scope="col" className="px-5 py-4">
                    ACTION
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleEquipment.map((item) => (
                  <EquipmentRow
                    key={item.id}
                    item={item}
                    status={item.availabilityStatus}
                    onAvailability={showAvailability}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ================= PAGINATION ================= */}

      {!loading && !error && sortedEquipment.length > 0 && (
        <section className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs leading-relaxed text-[#647876]">
            Reservations are subject to lab approval and equipment availability.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => changePage(currentPage - 1)}
              className="rounded-md border border-[#dce5e2] bg-white px-4 py-2.5 text-xs text-[#526e70] disabled:cursor-not-allowed disabled:opacity-50"
            >
              ‹ Previous
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  aria-label={`Page ${pageNumber}`}
                  aria-current={currentPage === pageNumber ? "page" : undefined}
                  onClick={() => changePage(pageNumber)}
                  className={`flex size-10 items-center justify-center rounded-md border text-sm ${
                    currentPage === pageNumber
                      ? "border-[#0b766e] bg-[#0b766e] text-white"
                      : "border-[#dce5e2] bg-white text-[#526e70]"
                  }`}
                >
                  {pageNumber}
                </button>
              ),
            )}

            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => changePage(currentPage + 1)}
              className="rounded-md border border-[#dce5e2] bg-white px-4 py-2.5 text-xs font-medium text-[#0b766e] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next ›
            </button>
          </div>
        </section>
      )}
    </StudentLayout>
  );
}
