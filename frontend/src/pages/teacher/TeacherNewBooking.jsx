import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import TeacherLayout from "../../layouts/TeacherLayout";
import Icon from "../../components/Icon";
import useAuth from "../../hooks/useAuth";

import {
  getResources,
  getResourceAvailability,
} from "../../services/resource.service";

import { getBookingRules, createBooking } from "../../services/booking.service";

// ================= STYLES =================

const cardClass = "rounded-xl border border-[#dce5e2] bg-white p-6";

const inputClass =
  "h-11 w-full rounded-lg border border-[#b1c5bf] bg-white px-3 text-sm text-[#142b2d] outline-none focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]";

const primaryClass =
  "rounded-lg bg-[#0b766e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#095e58] disabled:cursor-not-allowed disabled:opacity-50";

// ================= DATE HELPERS =================

function campusDate(timestamp = Date.now()) {
  return new Date(timestamp + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function campusTimestamp(date, time) {
  return `${date}T${time}:00+06:00`;
}

function formatDate(date) {
  if (!date) return "Not selected";

  return new Date(`${date}T00:00:00+06:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

// ================= VALIDATE BOOKING =================

function validateSlot(date, start, end, rules) {
  if (!date || !start || !end) {
    return "Select a date, start time and end time.";
  }

  const startMs = Date.parse(campusTimestamp(date, start));
  const endMs = Date.parse(campusTimestamp(date, end));

  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    return "Invalid booking date or time.";
  }

  if (endMs <= startMs) {
    return "End time must be after start time.";
  }

  if (startMs <= Date.now()) {
    return "Booking start time must be in the future.";
  }

  if (!rules) {
    return "Booking rules are not available.";
  }

  const duration = (endMs - startMs) / 60000;

  if (duration > rules.max_booking_minutes) {
    return `Maximum booking duration is ${rules.max_booking_minutes} minutes.`;
  }

  const latestStart = Date.now() + rules.advance_booking_days * 86400000;

  if (startMs > latestStart) {
    return `Bookings can only be made ${rules.advance_booking_days} days in advance.`;
  }

  return "";
}

// ================= AVAILABILITY LABEL =================

function availabilityLabel(result) {
  if (!result) return "Not checked";

  if (result.error) return "Check failed";

  if (result.available) return "Available";

  const labels = {
    booking_conflict: "Already booked",
    maintenance_conflict: "Under maintenance",
    inactive_resource: "Inactive",
  };

  return labels[result.reason] || "Unavailable";
}

// ================= INITIAL RESOURCE SELECTION =================

function getInitialResourceIds(params) {
  const multiple = params.get("resource_ids");

  if (multiple) {
    return [
      ...new Set(
        multiple
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean),
      ),
    ];
  }

  const single = params.get("resource_id");

  return single ? [single] : [];
}

// ================= TEACHER NEW BOOKING =================

function suggestionDateTime(value) {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const timeParts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
  const timeMap = Object.fromEntries(timeParts.map((part) => [part.type, part.value]));
  return { date: `${map.year}-${map.month}-${map.day}`, time: `${timeMap.hour}:${timeMap.minute}` };
}

export default function TeacherNewBooking() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [resources, setResources] = useState([]);
  const [rules, setRules] = useState(null);

  const [selectedIds, setSelectedIds] = useState(() =>
    getInitialResourceIds(params),
  );

  const [typeFilter, setTypeFilter] = useState(() =>
    ["lab", "equipment"].includes(params.get("type"))
      ? params.get("type")
      : "all",
  );

  const [search, setSearch] = useState("");

  const [date, setDate] = useState(() => params.get("date") || campusDate());

  const [startTime, setStartTime] = useState(() => params.get("start") || "");

  const [endTime, setEndTime] = useState(() => params.get("end") || "");

  const [purpose, setPurpose] = useState("");

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadRetry, setLoadRetry] = useState(0);

  const [checking, setChecking] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [availabilityError, setAvailabilityError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [createdBooking, setCreatedBooking] = useState(null);

  const submissionLock = useRef(false);
  const availabilityController = useRef(null);

  // ================= NAVIGATION =================

  const source = params.get("from");

  const backPath =
    source === "labs"
      ? "/teacher/labs"
      : source === "equipment"
        ? "/teacher/equipment"
        : source === "my-bookings"
          ? "/teacher/bookings"
          : "/teacher/dashboard";

  // ================= LOAD RESOURCES AND RULES =================

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      setLoading(true);
      setLoadError("");

      try {
        const [resourceData, ruleData] = await Promise.all([
          getResources(token, undefined, controller.signal),
          getBookingRules(token, controller.signal),
        ]);

        if (
          !Array.isArray(resourceData) ||
          !Number.isInteger(ruleData?.max_booking_minutes) ||
          !Number.isInteger(ruleData?.advance_booking_days)
        ) {
          throw new Error("Invalid resources or booking rules.");
        }

        if (!controller.signal.aborted) {
          setResources(resourceData);
          setRules(ruleData);

          // Remove preselected IDs that are not available.
          const validIds = new Set(resourceData.map((item) => String(item.id)));

          setSelectedIds((current) => current.filter((id) => validIds.has(id)));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => controller.abort();
  }, [token, loadRetry]);

  // ================= SELECTED RESOURCES =================

  const selectedResources = useMemo(
    () => resources.filter((item) => selectedIds.includes(String(item.id))),
    [resources, selectedIds],
  );

  const filteredResources = useMemo(() => {
    return resources.filter((item) => {
      const matchesType =
        typeFilter === "all" || item.resource_type === typeFilter;

      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        (item.location || "").toLowerCase().includes(search.toLowerCase());

      return matchesType && matchesSearch;
    });
  }, [resources, typeFilter, search]);

  // ================= BOOKING VALIDATION =================

  const slotError = validateSlot(date, startTime, endTime, rules);

  const durationMinutes = !slotError
    ? (Date.parse(campusTimestamp(date, endTime)) -
        Date.parse(campusTimestamp(date, startTime))) /
      60000
    : 0;

  const maxDate = rules
    ? campusDate(Date.now() + rules.advance_booking_days * 86400000)
    : undefined;

  const availabilityKey = JSON.stringify([
    token,
    [...selectedIds].sort(),
    date,
    startTime,
    endTime,
  ]);

  const availabilityReady = availability?.key === availabilityKey;

  const results = availabilityReady ? availability.results : {};

  const allAvailable =
    selectedResources.length > 0 &&
    selectedResources.length === selectedIds.length &&
    availabilityReady &&
    selectedResources.every(
      (item) => results[String(item.id)]?.available === true,
    );

  // ================= INVALIDATE AVAILABILITY =================

  function invalidateAvailability() {
    availabilityController.current?.abort();
    availabilityController.current = null;

    setAvailability(null);
    setChecking(false);
    setAvailabilityError("");
    setSubmitError("");
  }

  // ================= SELECT RESOURCE =================

  function toggleResource(id, checked) {
    invalidateAvailability();

    setSelectedIds((current) =>
      checked
        ? [...new Set([...current, id])]
        : current.filter((item) => item !== id),
    );
  }

  function selectAllVisible() {
    invalidateAvailability();

    setSelectedIds((current) => [
      ...new Set([
        ...current,
        ...filteredResources.map((item) => String(item.id)),
      ]),
    ]);
  }

  function clearSelection() {
    invalidateAvailability();
    setSelectedIds([]);
  }

  // ================= CHECK AVAILABILITY =================

  async function handleCheckAvailability() {
    if (selectedResources.length === 0) {
      setAvailabilityError("Select at least one resource.");
      return;
    }

    if (slotError) {
      setAvailabilityError(slotError);
      return;
    }

    availabilityController.current?.abort();

    const controller = new AbortController();
    availabilityController.current = controller;

    const ids = selectedResources.map((item) => String(item.id)).sort();

    const key = JSON.stringify([token, ids, date, startTime, endTime]);

    setAvailability(null);
    setAvailabilityError("");
    setChecking(true);

    try {
      const responses = await Promise.allSettled(
        ids.map((id) =>
          getResourceAvailability(
            token,
            id,
            campusTimestamp(date, startTime),
            campusTimestamp(date, endTime),
            controller.signal,
          ),
        ),
      );

      if (controller.signal.aborted) return;

      const nextResults = {};

      responses.forEach((response, index) => {
        nextResults[ids[index]] =
          response.status === "fulfilled" ? response.value : { error: true };
      });

      setAvailability({
        key,
        results: nextResults,
      });

      if (responses.some((item) => item.status === "rejected")) {
        setAvailabilityError(
          "Some availability checks failed. Refresh and try again.",
        );
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setAvailabilityError(error.message);
      }
    } finally {
      if (availabilityController.current === controller) {
        availabilityController.current = null;
        setChecking(false);
      }
    }
  }

  useEffect(() => {
    return () => availabilityController.current?.abort();
  }, []);

  // ================= SUBMIT BOOKING =================

  const canSubmit = Boolean(
    allAvailable &&
    purpose.trim() &&
    purpose.trim().length <= 500 &&
    !submitting &&
    !createdBooking,
  );

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit || submissionLock.current) return;

    if (slotError) {
      setSubmitError(slotError);
      return;
    }

    submissionLock.current = true;
    setSubmitting(true);
    setSubmitError("");
    setSuggestions([]);

    try {
      const data = await createBooking(token, {
        resource_ids: selectedResources.map((item) => String(item.id)),
        purpose: purpose.trim(),
        starts_at: campusTimestamp(date, startTime),
        ends_at: campusTimestamp(date, endTime),
      });

      setCreatedBooking(data.booking);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (error) {
      setSubmitError(error.message);
      setSuggestions(error.suggestions || []);

      // Server rechecks availability, so require a fresh check.
      invalidateAvailability();
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  // ================= RENDER =================

  return (
    <TeacherLayout pageTitle="New booking">
      <button
        type="button"
        disabled={submitting}
        onClick={() => navigate(backPath)}
        className="text-sm font-semibold text-[#0b766e] hover:underline"
      >
        ← Back
      </button>

      <h2 className="mt-4 text-3xl font-bold text-[#142b2d]">New booking</h2>

      <p className="mt-2 text-sm text-[#647876]">
        Reserve multiple laboratories and equipment in one request.
      </p>

      {/* ================= LOADING ================= */}

      {loading && (
        <div className={`${cardClass} mt-7 text-center`}>
          Loading resources and booking rules...
        </div>
      )}

      {/* ================= LOAD ERROR ================= */}

      {!loading && loadError && (
        <div
          role="alert"
          className="mt-7 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700"
        >
          <p>{loadError}</p>

          <button
            type="button"
            onClick={() => setLoadRetry((value) => value + 1)}
            className="mt-4 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* ================= SUCCESS ================= */}

      {createdBooking && (
        <section className={`${cardClass} mx-auto mt-7 max-w-2xl text-center`}>
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#e2f2eb] text-[#21694f]">
            <Icon name="check" size={32} />
          </div>

          <h3 className="mt-5 text-2xl font-semibold">
            Booking request submitted!
          </h3>

          <p className="mt-3 text-sm text-[#647876]">
            Your multiple-resource booking request is awaiting approval.
          </p>

          <div className="mt-6 rounded-lg bg-[#f4f7f6] p-5 text-left text-sm">
            <p>
              Booking reference: <strong>#{createdBooking.id}</strong>
            </p>

            <p className="mt-3">
              Date: <strong>{formatDate(date)}</strong>
            </p>

            <p className="mt-3">
              Time:{" "}
              <strong>
                {startTime}–{endTime}
              </strong>
            </p>

            <p className="mt-3">
              Resources:{" "}
              <strong>
                {createdBooking.items?.length ?? selectedResources.length}
              </strong>
            </p>

            <div className="mt-4 border-t border-[#dce5e2] pt-4">
              <p className="mb-2 font-semibold">Selected resources</p>

              <ul className="list-disc space-y-2 pl-5">
                {(createdBooking.items?.length
                  ? createdBooking.items
                  : selectedResources
                ).map((item) => (
                  <li key={item.resource_id || item.id}>
                    {item.resource_name || item.name}
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-4">
              Status:{" "}
              <strong className="text-[#946817]">
                {createdBooking.status}
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/teacher/bookings")}
            className={`${primaryClass} mt-6 w-full`}
          >
            View my bookings →
          </button>

          <button
            type="button"
            onClick={() => navigate("/teacher/dashboard")}
            className="mt-3 w-full rounded-lg border border-[#dce5e2] px-5 py-3 text-sm"
          >
            Back to dashboard
          </button>
        </section>
      )}

      {/* ================= BOOKING FORM ================= */}

      {!loading && !loadError && !createdBooking && (
        <form onSubmit={handleSubmit} className="mt-7">
          <fieldset
            disabled={submitting}
            className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
          >
            {/* ================= LEFT COLUMN ================= */}

            <div className="min-w-0 space-y-5">
              {/* RESOURCE SELECTION */}

              <section className={cardClass}>
                <div className="flex items-center gap-3">
                  <Icon name="building" size={22} />

                  <h3 className="text-lg font-semibold">Select resources</h3>
                </div>

                <p className="mt-2 text-sm text-[#647876]">
                  Select one or more labs and equipment for the same time
                  period.
                </p>

                {/* TYPE FILTER */}

                <div className="mt-5 grid grid-cols-3 gap-2">
                  {[
                    { value: "all", label: "All" },
                    { value: "lab", label: "Labs" },
                    { value: "equipment", label: "Equipment" },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setTypeFilter(item.value)}
                      aria-pressed={typeFilter === item.value}
                      className={`rounded-lg border px-3 py-3 text-sm font-medium ${
                        typeFilter === item.value
                          ? "border-[#0b766e] bg-[#eaf3ef] text-[#0b766e]"
                          : "border-[#dce5e2] bg-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* SEARCH */}

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search resources or locations..."
                  className={`${inputClass} mt-4`}
                />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-[#647876]">
                    {selectedResources.length} resource(s) selected
                  </span>

                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={selectAllVisible}
                      className="font-semibold text-[#0b766e]"
                    >
                      Select visible
                    </button>

                    <button
                      type="button"
                      onClick={clearSelection}
                      className="font-semibold text-red-600"
                    >
                      Clear all
                    </button>
                  </div>
                </div>

                {/* RESOURCE LIST */}

                <div className="mt-4 space-y-3">
                  {filteredResources.length === 0 && (
                    <p className="rounded-lg bg-[#f4f7f6] p-5 text-center text-sm text-[#647876]">
                      No matching resources found.
                    </p>
                  )}

                  {filteredResources.map((item) => {
                    const id = String(item.id);
                    const checked = selectedIds.includes(id);

                    return (
                      <label
                        key={id}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${
                          checked
                            ? "border-[#0b766e] bg-[#eaf3ef]"
                            : "border-[#dce5e2] hover:bg-[#f8faf9]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(event) =>
                            toggleResource(id, event.target.checked)
                          }
                          className="mt-1 size-4 accent-[#0b766e]"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#142b2d]">
                            {item.name}
                          </p>

                          <p className="mt-1 text-xs capitalize text-[#647876]">
                            {item.resource_type}
                            {item.location ? ` · ${item.location}` : ""}
                          </p>

                          {item.description && (
                            <p className="mt-2 text-xs text-[#647876]">
                              {item.description}
                            </p>
                          )}

                          {item.capacity != null && (
                            <p className="mt-2 text-xs text-[#647876]">
                              Capacity: {item.capacity}
                            </p>
                          )}
                        </div>

                        {checked && (
                          <Icon name="check" size={18} color="#0b766e" />
                        )}
                      </label>
                    );
                  })}
                </div>
              </section>

              {/* DATE AND TIME */}

              <section className={cardClass}>
                <h3 className="text-lg font-semibold">Select booking time</h3>

                <p className="mt-2 text-sm text-[#647876]">
                  All selected resources will share this booking period.
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold">
                      Booking date
                    </label>

                    <input
                      type="date"
                      required
                      min={campusDate()}
                      max={maxDate}
                      value={date}
                      onChange={(event) => {
                        invalidateAvailability();
                        setDate(event.target.value);
                      }}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold">
                      Time zone
                    </label>

                    <div className="flex h-11 items-center gap-2 text-sm text-[#647876]">
                      <Icon name="clock" size={18} />
                      Dhaka (UTC+06:00)
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold">
                      Start time
                    </label>

                    <input
                      type="time"
                      required
                      value={startTime}
                      onChange={(event) => {
                        invalidateAvailability();
                        setStartTime(event.target.value);
                      }}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold">
                      End time
                    </label>

                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={(event) => {
                        invalidateAvailability();
                        setEndTime(event.target.value);
                      }}
                      className={inputClass}
                    />
                  </div>
                </div>

                {slotError && date && startTime && endTime && (
                  <p
                    role="alert"
                    className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700"
                  >
                    {slotError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={
                    !selectedResources.length || Boolean(slotError) || checking
                  }
                  onClick={handleCheckAvailability}
                  className={`${primaryClass} mt-5 w-full`}
                >
                  {checking
                    ? "Checking all resources..."
                    : "Check availability"}
                </button>

                {availabilityError && (
                  <p role="alert" className="mt-3 text-xs text-red-600">
                    {availabilityError}
                  </p>
                )}

                {/* INDIVIDUAL AVAILABILITY */}

                {availabilityReady && (
                  <div className="mt-5 space-y-2">
                    <h4 className="text-sm font-semibold">
                      Availability results
                    </h4>

                    {selectedResources.map((item) => {
                      const result = results[String(item.id)];

                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-lg bg-[#f4f7f6] p-3 text-xs"
                        >
                          <span className="font-medium">{item.name}</span>

                          <span
                            className={
                              result?.available
                                ? "font-semibold text-green-700"
                                : "font-semibold text-red-600"
                            }
                          >
                            {availabilityLabel(result)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* BOOKING PURPOSE */}

              <section className={cardClass}>
                <h3 className="text-lg font-semibold">Booking details</h3>

                <label className="mb-2 mt-5 block text-xs font-semibold">
                  Purpose of booking
                </label>

                <textarea
                  required
                  rows={4}
                  maxLength={500}
                  value={purpose}
                  onChange={(event) => {
                    setPurpose(event.target.value);
                    setSubmitError("");
                  }}
                  placeholder="Describe your teaching, research or laboratory activity..."
                  className="w-full rounded-lg border border-[#b1c5bf] p-3 text-sm outline-none focus:border-[#0b766e]"
                />

                <p className="mt-2 text-right text-xs text-[#647876]">
                  {purpose.length}/500
                </p>
              </section>
            </div>

            {/* ================= RIGHT COLUMN ================= */}

            <div className="min-w-0 space-y-5 xl:sticky xl:top-6">
              {/* BOOKING SUMMARY */}

              <section className={cardClass}>
                <h3 className="text-lg font-semibold">Booking summary</h3>

                <div className="mt-5 space-y-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#647876]">Resources</span>
                    <strong>{selectedResources.length}</strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-[#647876]">Date</span>
                    <strong>{formatDate(date)}</strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-[#647876]">Time</span>
                    <strong>
                      {startTime && endTime
                        ? `${startTime}–${endTime}`
                        : "Not selected"}
                    </strong>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-[#647876]">Duration</span>
                    <strong>
                      {durationMinutes > 0 ? `${durationMinutes} minutes` : "—"}
                    </strong>
                  </div>
                </div>

                <div className="my-5 border-t border-[#dce5e2]" />

                <h4 className="text-sm font-semibold">Selected resources</h4>

                {selectedResources.length === 0 ? (
                  <p className="mt-3 text-xs text-[#647876]">
                    No resources selected.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2 text-xs">
                    {selectedResources.map((item) => (
                      <li key={item.id} className="flex gap-2">
                        <Icon name="check" size={15} color="#0b766e" />
                        {item.name}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="my-5 border-t border-[#dce5e2]" />

                <div
                  role="status"
                  className={`rounded-lg p-3 text-xs ${
                    allAvailable
                      ? "bg-[#e2f2eb] text-[#21694f]"
                      : "bg-[#f1f6f4] text-[#526e70]"
                  }`}
                >
                  {allAvailable
                    ? "All selected resources are available."
                    : "Check availability of all selected resources before submitting."}
                </div>

                {submitError && (
                  <p
                    role="alert"
                    className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700"
                  >
                    {submitError}
                  </p>
                )}
                {suggestions.length > 0 && (
                  <div className="mb-4 rounded-lg border border-[#dce5e2] bg-[#f4f8f6] p-3">
                    <p className="text-xs font-semibold text-[#142b2d]">Nearest available slots</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {suggestions.map((slot) => {
                        const start = suggestionDateTime(slot.starts_at);
                        const end = suggestionDateTime(slot.ends_at);
                        return (
                          <button key={slot.starts_at} type="button" onClick={() => { setDate(start.date); setStartTime(start.time); setEndTime(end.time); setSuggestions([]); setSubmitError(""); }} className="rounded-lg border border-[#b9ddd0] bg-white px-3 py-2 text-left text-xs font-semibold text-[#0b766e] hover:bg-[#eaf3ef]">
                            {start.date} · {start.time}–{end.time}
                            <span className="ml-2 font-normal">Use slot</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!canSubmit}
                  className={`${primaryClass} mt-5 w-full`}
                >
                  {submitting
                    ? "Submitting request..."
                    : "Submit booking request →"}
                </button>

                <button
                  type="button"
                  onClick={() => navigate(backPath)}
                  className="mt-3 w-full rounded-lg border border-[#dce5e2] px-5 py-3 text-sm"
                >
                  Cancel
                </button>
              </section>

              {/* BOOKING RULES */}

              {rules && (
                <section className={cardClass}>
                  <h3 className="text-sm font-semibold">Booking rules</h3>

                  <div className="mt-4 space-y-3 text-xs text-[#526e70]">
                    <p>Maximum duration: {rules.max_booking_minutes} minutes</p>

                    <p>Advance booking: {rules.advance_booking_days} days</p>

                    <p>Subject to availability and administrator approval.</p>
                  </div>
                </section>
              )}

              <section className="rounded-xl bg-[#eaf3ef] p-5">
                <h3 className="text-sm font-semibold">What happens next?</h3>

                <p className="mt-3 text-xs leading-relaxed text-[#526e70]">
                  One booking request will be created for all selected
                  resources. The request remains pending until the administrator
                  approves it.
                </p>
              </section>
            </div>
          </fieldset>
        </form>
      )}
    </TeacherLayout>
  );
}
