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
  "rounded-md bg-[#0b766e] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#095e58]";

// ================= LAB ICON =================

function getLabIcon(name) {
  const text = name.toLowerCase();

  if (text.includes("network")) return "network";
  if (text.includes("electronic")) return "bolt";
  if (text.includes("computer")) return "monitor";
  if (text.includes("programming")) return "monitor";
  if (text.includes("robotics")) return "monitor";

  return "building";
}

// ================= AVAILABILITY STATUS =================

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
    detail: "Checking availability...",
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

// ================= LAB CARD =================

function LabCard({
  lab,
  view,
  status,
  date,
  startTime,
  endTime,
  onAvailability,
}) {
  const config = statusConfig[status];

  const formattedDate = date
    ? new Date(`${date}T00:00:00+06:00`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Dhaka",
      })
    : "";

  return (
    <article
      className={`${cardClass} flex flex-col p-5 transition duration-200 hover:border-[#b1c5bf] hover:shadow-sm ${
        view === "list" ? "sm:flex-row sm:items-center sm:gap-8" : ""
      }`}
    >
      <div className="min-w-0 flex-1">
        {/* Icon and Status */}

        <div className="flex items-center justify-between gap-3">
          <span className="flex size-11 items-center justify-center rounded-lg bg-[#eaf3ef] text-[#0b766e]">
            <Icon name={getLabIcon(lab.name)} size={22} />
          </span>

          <span
            className={`rounded-full px-4 py-1.5 text-xs font-medium ${config.style}`}
          >
            {config.label}
          </span>
        </div>

        {/* Laboratory Information */}

        <h3 className="mt-5 text-xl font-semibold tracking-tight">
          {lab.name}
        </h3>

        <p className="mt-2 text-sm text-[#647876]">
          {lab.location || "Location not specified"}
        </p>

        <p className="mt-5 text-sm font-medium text-[#21694f]">
          {lab.capacity != null
            ? `Total capacity: ${lab.capacity}`
            : "Capacity not specified"}
        </p>

        <p className="mt-3 mb-5 text-xs leading-relaxed text-[#647876]">
          {lab.description || "No description available."}
        </p>
      </div>

      {/* Availability and Action */}

      <div
        className={`mt-auto flex flex-wrap items-center justify-between gap-3 border-[#dce5e2] ${
          view === "list"
            ? "border-t pt-4 sm:mt-0 sm:min-w-[220px] sm:flex-col sm:items-stretch sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6"
            : "border-t pt-4"
        }`}
      >
        <div>
          <p className="text-[10px] font-semibold text-[#526e70]">
            SELECTED SLOT
          </p>

          <p className="mt-2 text-xs font-medium">
            {formattedDate && startTime && endTime
              ? `${formattedDate} · ${startTime}–${endTime}`
              : "No time selected"}
          </p>

          <p className="mt-2 text-[11px] text-[#647876]">{config.detail}</p>
        </div>

        <button
          type="button"
          disabled={status === "checking"}
          onClick={() => onAvailability(lab, status)}
          className={`${actionClass} disabled:cursor-not-allowed disabled:opacity-50`}
        >
          {status === "available"
            ? "Book lab →"
            : status === "booked" ||
                status === "maintenance" ||
                status === "inactive"
              ? "View details →"
              : "View availability →"}
        </button>
      </div>
    </article>
  );
}

// ================= BROWSE LABS PAGE =================

export default function BrowseLabs({
  Layout = StudentLayout,
  bookingPath = "/student/bookings/new",
}) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("q") || "";

  const [labs, setLabs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [sortBy, setSortBy] = useState("name");
  const [view, setView] = useState("grid");
  const [location, setLocation] = useState("");

  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [availabilitySnapshot, setAvailabilitySnapshot] = useState(null);

  const [resourceRetry, setResourceRetry] = useState(0);

  const [availabilityRetry, setAvailabilityRetry] = useState(0);

  // ================= FETCH LABORATORIES =================

  useEffect(() => {
    const controller = new AbortController();

    async function loadLabs() {
      setLoading(true);
      setError("");
      setAvailabilitySnapshot(null);

      try {
        const resources = await getResources(token, "lab", controller.signal);

        if (!Array.isArray(resources)) {
          throw new Error("Invalid resource response");
        }

        if (!controller.signal.aborted) {
          setLabs(resources);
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

    loadLabs();

    return () => controller.abort();
  }, [token, resourceRetry]);

  // ================= VALIDATE DATE AND TIME =================

  const hasCompleteSlot = Boolean(date && startTime && endTime);

  // All selected times represent Bangladesh campus time.

  const startsAt = hasCompleteSlot ? `${date}T${startTime}:00+06:00` : "";

  const endsAt = hasCompleteSlot ? `${date}T${endTime}:00+06:00` : "";

  const validSlot =
    hasCompleteSlot &&
    Number.isFinite(Date.parse(startsAt)) &&
    Number.isFinite(Date.parse(endsAt)) &&
    Date.parse(endsAt) > Date.parse(startsAt);

  const slotError =
    hasCompleteSlot && !validSlot ? "End time must be after start time." : "";

  const canCheck = validSlot && !loading && !error && labs.length > 0;

  // Identifies the exact request being displayed.

  const availabilityKey = JSON.stringify([
    startsAt,
    endsAt,
    labs.map((lab) => lab.id),
    availabilityRetry,
  ]);

  const availabilityReady =
    canCheck && availabilitySnapshot?.key === availabilityKey;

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
        labs.map((lab) =>
          getResourceAvailability(
            token,
            lab.id,
            startsAt,
            endsAt,
            controller.signal,
          ),
        ),
      );

      if (controller.signal.aborted) return;

      const availability = {};

      results.forEach((result, index) => {
        const resourceId = labs[index].id;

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
        results: availability,
      });
    }

    loadAvailability();

    return () => controller.abort();
  }, [token, labs, startsAt, endsAt, canCheck, availabilityKey]);

  // ================= ADD LIVE STATUS TO LABS =================

  const labsWithStatus = labs.map((lab) => ({
    ...lab,
    availabilityStatus: getStatus(availabilityResults[lab.id], checking),
  }));

  // ================= STATUS COUNTS =================

  const counts = {
    all: labsWithStatus.length,

    available: labsWithStatus.filter(
      (lab) => lab.availabilityStatus === "available",
    ).length,

    booked: labsWithStatus.filter((lab) => lab.availabilityStatus === "booked")
      .length,

    maintenance: labsWithStatus.filter(
      (lab) => lab.availabilityStatus === "maintenance",
    ).length,
  };

  const hasAvailabilityErrors =
    availabilityReady &&
    labsWithStatus.some((lab) => lab.availabilityStatus === "error");

  // ================= LOCATION OPTIONS =================

  const locations = [
    ...new Set(labs.map((lab) => lab.location).filter(Boolean)),
  ].sort();

  // ================= FILTER LABORATORIES =================

  const filteredLabs = labsWithStatus.filter((lab) => {
    const searchableText = `
      ${lab.name}
      ${lab.location || ""}
      ${lab.description || ""}
    `.toLowerCase();

    const matchesSearch = searchableText.includes(search.trim().toLowerCase());

    const matchesLocation = !location || lab.location === location;

    const matchesStatus =
      !availabilityReady ||
      statusFilter === "all" ||
      lab.availabilityStatus === statusFilter;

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

  const sortedLabs = [...filteredLabs].sort((a, b) => {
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

  const totalPages = Math.max(1, Math.ceil(sortedLabs.length / PAGE_SIZE));

  const requestedPage = Number.parseInt(searchParams.get("page"), 10) || 1;

  const currentPage = Math.max(1, Math.min(requestedPage, totalPages));

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const visibleLabs = sortedLabs.slice(startIndex, startIndex + PAGE_SIZE);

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

  function showAvailability(lab, status) {
    if (!validSlot) {
      setNotice("Please select a valid date, start time and end time first.");

      document.getElementById("availability-date")?.focus();
    } else if (status === "available") {
      const params = new URLSearchParams({
        type: "lab",
        resource_id: String(lab.id),
        date,
        start: startTime,
        end: endTime,
        from: "labs",
      });

      navigate(`${bookingPath}?${params.toString()}`);

      return;
    } else {
      setNotice(`${lab.name}: ${statusConfig[status].detail}.`);
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  const filters = [
    { key: "all", label: "All labs" },
    { key: "available", label: "Available" },
    { key: "booked", label: "Booked" },
    { key: "maintenance", label: "Maintenance" },
  ];

  return (
    <Layout pageTitle="Browse labs">
      {/* ================= PAGE HEADING ================= */}

      <section className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-[#142b2d]">
            Find your next workspace
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-[#526e70]">
            Explore campus labs, check availability, and reserve a space for
            your next idea.
          </p>
        </div>

        <div className="hidden text-right text-xs text-[#526e70] sm:block">
          <p className="text-[10px] font-semibold">FALL 2026</p>

          <p className="mt-3">East West University</p>
        </div>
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
            className="text-xl"
          >
            ×
          </button>
        </div>
      )}

      {/* ================= FILTER PANEL ================= */}

      <section className={`${cardClass} mt-7 p-5`}>
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-[1.5fr_1fr_1fr_0.8fr_0.8fr]">
          {/* Search */}

          <div className="min-w-0">
            <label
              htmlFor="lab-search"
              className="mb-2 block text-xs font-medium text-[#526e70]"
            >
              Search laboratories
            </label>

            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#526e70]">
                <Icon name="search" size={18} />
              </span>

              <input
                id="lab-search"
                type="search"
                placeholder="Lab name or location"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                className={`${inputClass} pl-11`}
              />
            </div>
          </div>

          {/* Location Filter */}

          <div className="min-w-0">
            <label
              htmlFor="lab-location"
              className="mb-2 block text-xs font-medium text-[#526e70]"
            >
              Location
            </label>

            <select
              id="lab-location"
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

          {/* Date Filter */}

          <div className="min-w-0">
            <label
              htmlFor="availability-date"
              className="mb-2 block text-xs font-medium text-[#526e70]"
            >
              Booking date
            </label>

            <input
              id="availability-date"
              type="date"
              value={date}
              onChange={(event) => changeSlot(setDate, event.target.value)}
              className={inputClass}
            />
          </div>

          {/* Start Time */}

          <div className="min-w-0">
            <label
              htmlFor="start-time"
              className="mb-2 block text-xs font-medium text-[#526e70]"
            >
              Start time
            </label>

            <input
              id="start-time"
              type="time"
              value={startTime}
              onChange={(event) => changeSlot(setStartTime, event.target.value)}
              className={inputClass}
            />
          </div>

          {/* End Time */}

          <div className="min-w-0">
            <label
              htmlFor="end-time"
              className="mb-2 block text-xs font-medium text-[#526e70]"
            >
              End time
            </label>

            <input
              id="end-time"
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
              ? "Checking laboratory availability..."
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
      </section>

      {/* ================= AVAILABILITY ERROR ================= */}

      {hasAvailabilityErrors && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700"
        >
          <p>
            Availability could not be checked for some labs. Failed checks are
            excluded from the status counts.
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

      <section className="my-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm font-semibold text-[#142b2d]">
          {loading
            ? "Loading laboratories..."
            : error
              ? "Laboratories unavailable"
              : sortedLabs.length > 0
                ? `Showing ${startIndex + 1}–${startIndex + visibleLabs.length} of ${sortedLabs.length} labs`
                : "Showing 0 labs"}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="sort" className="text-xs text-[#647876]">
            Sort by
          </label>

          <select
            id="sort"
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              changePage(1);
            }}
            className="h-11 rounded-lg border border-[#dce5e2] bg-white px-4 text-sm outline-none focus:border-[#0b766e]"
          >
            <option value="name">Name (A–Z)</option>

            <option value="name-desc">Name (Z–A)</option>

            <option value="capacity">Highest capacity</option>

            <option value="availability" disabled={!availabilityReady}>
              Availability
            </option>
          </select>

          {/* Grid View */}

          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            onClick={() => setView("grid")}
            className={`flex size-11 items-center justify-center rounded-md border border-[#dce5e2] transition ${
              view === "grid"
                ? "bg-[#e2f2eb] text-[#0b766e]"
                : "bg-white text-[#647876]"
            }`}
          >
            <Icon name="grid" size={20} />
          </button>

          {/* List View */}

          <button
            type="button"
            aria-label="List view"
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
            className={`flex size-11 items-center justify-center rounded-md border border-[#dce5e2] transition ${
              view === "list"
                ? "bg-[#e2f2eb] text-[#0b766e]"
                : "bg-white text-[#647876]"
            }`}
          >
            <Icon name="list" size={20} />
          </button>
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
            Loading laboratories from the database...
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
            Unable to load laboratories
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

      {!loading && !error && visibleLabs.length === 0 && (
        <div className={`${cardClass} p-16 text-center`}>
          <div className="mx-auto flex size-14 items-center justify-center rounded-xl bg-[#eaf3ef] text-[#0b766e]">
            <Icon name="search" size={28} />
          </div>

          <h3 className="mt-5 text-xl font-semibold">No laboratories found</h3>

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

      {/* ================= LABORATORY CARDS ================= */}

      {!loading && !error && visibleLabs.length > 0 && (
        <section
          aria-busy={checking}
          className={`grid gap-6 ${
            view === "grid" ? "md:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"
          }`}
        >
          {visibleLabs.map((lab) => (
            <LabCard
              key={lab.id}
              lab={lab}
              view={view}
              status={lab.availabilityStatus}
              date={date}
              startTime={startTime}
              endTime={endTime}
              onAvailability={showAvailability}
            />
          ))}
        </section>
      )}

      {/* ================= PAGINATION ================= */}

      {!loading && !error && sortedLabs.length > 0 && (
        <section className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-[#647876]">
            Showing {visibleLabs.length} of {sortedLabs.length} matching
            laboratories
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
    </Layout>
  );
}
