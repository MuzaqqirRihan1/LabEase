import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import StudentLayout from "../layouts/StudentLayout";
import Icon from "../components/Icon";
import useAuth from "../hooks/useAuth";

import {
  getResources,
  getResourceAvailability,
} from "../services/resource.service";

import { getBookingRules, createBooking } from "../services/booking.service";

// ================= STYLES =================

const cardClass = "rounded-xl border border-[#dce5e2] bg-white p-6";

const inputClass =
  "h-11 w-full min-w-0 rounded-lg border border-[#b1c5bf] bg-white px-3 text-sm text-[#142b2d] outline-none transition focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]";

const labelClass = "mb-2 block text-xs font-semibold text-[#142b2d]";

const primaryClass =
  "rounded-lg bg-[#0b766e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#095e58] disabled:cursor-not-allowed disabled:opacity-50";

const presetSlots = [
  { start: "09:00", end: "10:00" },
  { start: "10:00", end: "11:00" },
  { start: "11:00", end: "12:00" },
  { start: "14:00", end: "15:00" },
];

// ================= DATE HELPERS =================

function campusDate(timestamp = Date.now()) {
  return new Date(timestamp + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function campusTimestamp(date, time) {
  return `${date}T${time}:00+06:00`;
}

function slotKey(start, end) {
  return `${start}-${end}`;
}

function formatDate(date) {
  if (!date) return "Not selected";

  const value = new Date(`${date}T00:00:00+06:00`);

  if (!Number.isFinite(value.getTime())) {
    return "Invalid date";
  }

  return value.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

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

  const now = Date.now();

  if (startMs <= now) {
    return "Booking start time must be in the future.";
  }

  if (!rules) {
    return "Booking rules are not available.";
  }

  const duration = (endMs - startMs) / 60000;

  if (duration > rules.max_booking_minutes) {
    return `Maximum booking duration is ${rules.max_booking_minutes} minutes.`;
  }

  const latestStart = now + rules.advance_booking_days * 86400000;

  if (startMs > latestStart) {
    return `Bookings can only be made ${rules.advance_booking_days} days in advance.`;
  }

  return "";
}

// ================= AVAILABILITY LABELS =================

function availabilityLabel(result) {
  if (!result) return "Not checked";

  if (result.error) return "Check failed";

  if (result.available === true) return "Available";

  switch (result.reason) {
    case "booking_conflict":
      return "Booked";

    case "maintenance_conflict":
      return "Maintenance";

    case "inactive_resource":
      return "Inactive";

    default:
      return "Unavailable";
  }
}

// ================= SECTION HEADING =================

function StepHeading({ number, title, description }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="flex size-8 items-center justify-center rounded-lg bg-[#eaf3ef] text-sm font-semibold text-[#0b766e]">
          {number}
        </span>

        <h3 className="text-lg font-semibold">{title}</h3>
      </div>

      <p className="mt-3 text-sm text-[#647876]">{description}</p>
    </>
  );
}

// ================= NEW BOOKING PAGE =================

function suggestionDateTime(value) {
  const date = new Date(value);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const timeMap = Object.fromEntries(
    timeParts.map((part) => [part.type, part.value]),
  );
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${timeMap.hour}:${timeMap.minute}`,
  };
}

export default function NewBooking() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  // Accept preselected values from Browse Labs or Equipment.

  const [type, setType] = useState(() =>
    params.get("type") === "equipment" ? "equipment" : "lab",
  );

  const [resourceId, setResourceId] = useState(
    () => params.get("resource_id") || "",
  );

  const [date, setDate] = useState(() => params.get("date") || campusDate());

  const [startTime, setStartTime] = useState(() => params.get("start") || "");

  const [endTime, setEndTime] = useState(() => params.get("end") || "");

  const [purpose, setPurpose] = useState("");

  const [resources, setResources] = useState([]);
  const [rules, setRules] = useState(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadRetry, setLoadRetry] = useState(0);

  const [snapshot, setSnapshot] = useState(null);
  const [availabilityRetry, setAvailabilityRetry] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [createdBooking, setCreatedBooking] = useState(null);

  const submissionLock = useRef(false);

  // ================= BACK NAVIGATION =================

  const source = params.get("from");

  const backPath =
    source === "labs"
      ? "/student/labs"
      : source === "equipment"
        ? "/student/equipment"
        : source === "my-bookings"
          ? "/student/bookings"
          : "/student/dashboard";

  const backLabel =
    source === "labs"
      ? "Back to browse labs"
      : source === "equipment"
        ? "Back to equipment"
        : source === "my-bookings"
          ? "Back to my bookings"
          : "Back to dashboard";

  // ================= LOAD RESOURCES AND RULES =================

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      setLoading(true);
      setLoadError("");
      setSnapshot(null);

      try {
        const [resourceData, ruleData] = await Promise.all([
          getResources(token, undefined, controller.signal),
          getBookingRules(token, controller.signal),
        ]);

        if (
          !Array.isArray(resourceData) ||
          !Number.isInteger(ruleData?.max_booking_minutes) ||
          ruleData.max_booking_minutes <= 0 ||
          !Number.isInteger(ruleData?.advance_booking_days) ||
          ruleData.advance_booking_days < 0
        ) {
          throw new Error("Invalid resources or booking rules.");
        }

        if (!controller.signal.aborted) {
          setResources(resourceData);
          setRules(ruleData);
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

  // ================= SELECTED RESOURCE =================

  const filteredResources = resources.filter(
    (item) => item.resource_type === type,
  );

  const resource = filteredResources.find(
    (item) => String(item.id) === resourceId,
  );

  const selectedId = resource ? String(resource.id) : "";

  const slotError = validateSlot(date, startTime, endTime, rules);

  const durationMinutes = !slotError
    ? (Date.parse(campusTimestamp(date, endTime)) -
        Date.parse(campusTimestamp(date, startTime))) /
      60000
    : 0;

  const maxDate = rules
    ? campusDate(Date.now() + rules.advance_booking_days * 86400000)
    : undefined;

  // ================= CHECK TIME SLOTS =================

  const canCheck = Boolean(
    selectedId && date && rules && !loading && !loadError && !createdBooking,
  );

  const availabilityKey = JSON.stringify([
    selectedId,
    date,
    startTime,
    endTime,
    availabilityRetry,
  ]);

  const availabilityReady =
    canCheck && snapshot?.key === availabilityKey && snapshot?.token === token;

  const checking = canCheck && !availabilityReady;

  const results = availabilityReady ? snapshot.results : {};

  useEffect(() => {
    if (!canCheck) return;

    const controller = new AbortController();

    async function checkSlots() {
      const candidates = [...presetSlots, { start: startTime, end: endTime }];

      const uniqueSlots = [
        ...new Map(
          candidates.map((slot) => [slotKey(slot.start, slot.end), slot]),
        ).values(),
      ].filter((slot) => !validateSlot(date, slot.start, slot.end, rules));

      const responses = await Promise.allSettled(
        uniqueSlots.map((slot) =>
          getResourceAvailability(
            token,
            selectedId,
            campusTimestamp(date, slot.start),
            campusTimestamp(date, slot.end),
            controller.signal,
          ),
        ),
      );

      if (controller.signal.aborted) return;

      const nextResults = {};

      responses.forEach((response, index) => {
        const slot = uniqueSlots[index];

        nextResults[slotKey(slot.start, slot.end)] =
          response.status === "fulfilled" ? response.value : { error: true };
      });

      setSnapshot({
        key: availabilityKey,
        token,
        results: nextResults,
      });
    }

    checkSlots();

    return () => controller.abort();
  }, [
    canCheck,
    token,
    selectedId,
    date,
    startTime,
    endTime,
    rules,
    availabilityKey,
  ]);

  const selectedResult = results[slotKey(startTime, endTime)];

  const isAvailable =
    !slotError && availabilityReady && selectedResult?.available === true;

  // ================= EVENT HANDLERS =================

  function changeType(value) {
    if (type === value) return;

    setType(value);
    setResourceId("");
    setSnapshot(null);
    setSubmitError("");
  }

  function changeSelection(setValue, value) {
    setValue(value);
    setSnapshot(null);
    setSubmitError("");
  }

  function selectSlot(slot) {
    setStartTime(slot.start);
    setEndTime(slot.end);
    setSnapshot(null);
    setSubmitError("");
  }

  function refreshAvailability() {
    setSnapshot(null);
    setAvailabilityRetry((value) => value + 1);
  }

  const canSubmit = Boolean(
    resource &&
    isAvailable &&
    purpose.trim() &&
    purpose.trim().length <= 500 &&
    !submitting &&
    !createdBooking,
  );

  // ================= SUBMIT BOOKING =================

  async function handleSubmit(event) {
    event.preventDefault();

    if (!canSubmit || submissionLock.current) return;

    const validationError = validateSlot(date, startTime, endTime, rules);

    if (validationError) {
      setSubmitError(validationError);
      return;
    }

    submissionLock.current = true;
    setSubmitting(true);
    setSubmitError("");
    setSuggestions([]);

    try {
      const data = await createBooking(token, {
        resource_id: selectedId,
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

      // Availability may have changed since the last check.
      refreshAvailability();
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <StudentLayout pageTitle="My bookings / New booking">
      {/* ================= PAGE HEADING ================= */}

      <button
        type="button"
        disabled={submitting}
        onClick={() => navigate(backPath)}
        className="text-sm font-semibold text-[#0b766e] hover:underline disabled:opacity-50"
      >
        ← {backLabel}
      </button>

      <h2 className="mt-4 text-3xl font-bold tracking-tight">New booking</h2>

      <p className="mt-2 text-sm text-[#647876]">
        Reserve a campus lab or equipment for your coursework.
      </p>

      {/* ================= LOADING ================= */}

      {loading && (
        <div role="status" className={`${cardClass} mt-7 text-center text-sm`}>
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

      {/* ================= BOOKING SUCCESS ================= */}

      {createdBooking && (
        <section
          role="status"
          className={`${cardClass} mx-auto mt-7 max-w-2xl text-center`}
        >
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#e2f2eb] text-[#21694f]">
            <Icon name="check" size={32} />
          </div>

          <h3 className="mt-5 text-2xl font-semibold">
            Booking request submitted!
          </h3>

          <p className="mt-3 text-sm text-[#647876]">
            Your reservation request has been saved. It is awaiting approval.
          </p>

          <div className="mt-6 space-y-4 rounded-lg bg-[#f4f7f6] p-5 text-left text-sm">
            <div className="flex justify-between gap-3">
              <span>Booking reference</span>
              <strong>#{createdBooking.id}</strong>
            </div>

            <div className="flex justify-between gap-3">
              <span>Resource</span>
              <strong>
                {createdBooking.items?.[0]?.resource_name || resource?.name}
              </strong>
            </div>

            <div className="flex justify-between gap-3">
              <span>Date</span>
              <strong>{formatDate(date)}</strong>
            </div>

            <div className="flex justify-between gap-3">
              <span>Time</span>
              <strong>
                {startTime}–{endTime}
              </strong>
            </div>

            <div className="flex justify-between gap-3">
              <span>Status</span>

              <span className="rounded-full bg-[#fcf2dc] px-4 py-1 text-xs font-semibold capitalize text-[#946817]">
                {createdBooking.status}
              </span>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => navigate("/student/bookings")}
              className={primaryClass}
            >
              View my bookings →
            </button>

            <button
              type="button"
              onClick={() => navigate("/student/dashboard")}
              className={primaryClass}
            >
              Back to dashboard
            </button>
          </div>
        </section>
      )}

      {/* ================= BOOKING FORM ================= */}

      {!loading && !loadError && !createdBooking && (
        <form onSubmit={handleSubmit} className="mt-7">
          <fieldset
            disabled={submitting}
            className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,2.15fr)_minmax(0,1fr)]"
          >
            {/* ================= LEFT COLUMN ================= */}

            <div className="min-w-0 space-y-5">
              {/* STEP 1 — CHOOSE RESOURCE */}

              <section className={cardClass}>
                <StepHeading
                  number={1}
                  title="Choose a resource"
                  description="Select what you want to reserve."
                />

                <div className="mt-5 grid grid-cols-2 gap-3">
                  {[
                    { value: "lab", label: "Lab", icon: "building" },
                    { value: "equipment", label: "Equipment", icon: "monitor" },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={type === item.value}
                      onClick={() => changeType(item.value)}
                      className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-medium transition ${
                        type === item.value
                          ? "border-[#0b766e] bg-[#eaf3ef] text-[#0b766e]"
                          : "border-[#b1c5bf] bg-white text-[#526e70]"
                      }`}
                    >
                      <Icon name={item.icon} size={18} />
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="mt-5">
                  <label htmlFor="booking-resource" className={labelClass}>
                    {type === "lab" ? "Laboratory" : "Equipment"}
                  </label>

                  <select
                    id="booking-resource"
                    required
                    value={selectedId}
                    onChange={(event) =>
                      changeSelection(setResourceId, event.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Select a resource</option>

                    {filteredResources.map((item) => (
                      <option key={item.id} value={String(item.id)}>
                        {item.name}
                        {item.location ? ` · ${item.location}` : ""}
                      </option>
                    ))}
                  </select>

                  {resource?.capacity != null && (
                    <p className="mt-3 text-xs text-[#647876]">
                      Recorded capacity: {resource.capacity}
                    </p>
                  )}
                </div>
              </section>

              {/* STEP 2 — SELECT TIME */}

              <section className={cardClass}>
                <StepHeading
                  number={2}
                  title="Select a time"
                  description="Choose a date and an available time slot."
                />

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="booking-date" className={labelClass}>
                      Booking date
                    </label>

                    <input
                      id="booking-date"
                      type="date"
                      required
                      min={campusDate()}
                      max={maxDate}
                      value={date}
                      onChange={(event) =>
                        changeSelection(setDate, event.target.value)
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <p className={labelClass}>Time zone</p>

                    <div className="flex h-11 items-center gap-2 text-sm text-[#647876]">
                      <Icon name="clock" size={18} />
                      Dhaka (UTC+06:00)
                    </div>
                  </div>
                </div>

                {/* Preset time slots */}

                <p className="mb-3 mt-5 text-xs font-semibold">Time slots</p>

                <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                  {presetSlots.map((slot) => {
                    const issue = validateSlot(
                      date,
                      slot.start,
                      slot.end,
                      rules,
                    );

                    const result = results[slotKey(slot.start, slot.end)];

                    const selected =
                      startTime === slot.start && endTime === slot.end;

                    const open = !issue && result?.available === true;

                    let label = "Select resource";

                    if (issue) {
                      label = "Not bookable";
                    } else if (checking) {
                      label = "Checking...";
                    } else if (selected && open) {
                      label = "Selected";
                    } else if (open) {
                      label = "Open";
                    } else if (resource) {
                      label = availabilityLabel(result);
                    }

                    return (
                      <button
                        key={slotKey(slot.start, slot.end)}
                        type="button"
                        disabled={!open}
                        aria-pressed={selected}
                        onClick={() => selectSlot(slot)}
                        className={`rounded-lg border p-3 text-left transition disabled:cursor-not-allowed disabled:bg-[#f1f6f4] disabled:text-[#647876] ${
                          selected && open
                            ? "border-[#0b766e] bg-[#eaf3ef]"
                            : "border-[#dce5e2] bg-white"
                        }`}
                      >
                        <p className="text-sm font-semibold">
                          {slot.start}–{slot.end}
                        </p>

                        <p className="mt-1 text-xs">{label}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Custom time range */}

                <p className="mt-5 text-xs font-semibold">
                  Or select a custom time range
                </p>

                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="booking-start" className={labelClass}>
                      Start time
                    </label>

                    <input
                      id="booking-start"
                      type="time"
                      required
                      value={startTime}
                      onChange={(event) =>
                        changeSelection(setStartTime, event.target.value)
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="booking-end" className={labelClass}>
                      End time
                    </label>

                    <input
                      id="booking-end"
                      type="time"
                      required
                      value={endTime}
                      onChange={(event) =>
                        changeSelection(setEndTime, event.target.value)
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                {date && startTime && endTime && slotError && (
                  <p
                    role="alert"
                    className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700"
                  >
                    {slotError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!canCheck || checking}
                  onClick={refreshAvailability}
                  className="mt-4 text-xs font-semibold text-[#0b766e] hover:underline disabled:opacity-40"
                >
                  Refresh availability
                </button>
              </section>

              {/* STEP 3 — BOOKING DETAILS */}

              <section className={cardClass}>
                <StepHeading
                  number={3}
                  title="Add booking details"
                  description="Tell the lab team how you plan to use the resource."
                />

                <div className="mt-5">
                  <label htmlFor="booking-purpose" className={labelClass}>
                    Purpose
                  </label>

                  <textarea
                    id="booking-purpose"
                    required
                    rows={4}
                    maxLength={500}
                    value={purpose}
                    placeholder="Describe your coursework, research or project activity."
                    onChange={(event) => {
                      setPurpose(event.target.value);
                      setSubmitError("");
                    }}
                    className="w-full resize-y rounded-lg border border-[#b1c5bf] p-3 text-sm outline-none focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]"
                  />

                  <div className="mt-2 text-right text-xs text-[#647876]">
                    {purpose.length}/500
                  </div>
                </div>

                <div className="mt-4 rounded-lg bg-[#f4f7f6] p-4 text-xs leading-relaxed text-[#526e70]">
                  This booking reserves one whole resource. Individual seat and
                  equipment quantity reservations are not supported yet.
                </div>
              </section>
            </div>

            {/* ================= RIGHT COLUMN ================= */}

            <div className="min-w-0 space-y-5 xl:sticky xl:top-6">
              {/* BOOKING SUMMARY */}

              <section className={cardClass}>
                <h3 className="text-lg font-semibold">Booking summary</h3>

                <p className="mt-2 text-sm text-[#647876]">
                  Review your selection before submitting.
                </p>

                <div className="mt-5 flex items-center gap-3 rounded-lg bg-[#eaf3ef] p-4">
                  <span className="rounded-lg bg-white p-3 text-[#0b766e]">
                    <Icon
                      name={type === "lab" ? "building" : "monitor"}
                      size={20}
                    />
                  </span>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      {resource?.name || "No resource selected"}
                    </p>

                    <p className="mt-1 text-xs text-[#647876]">
                      {resource?.location || "Select a resource first"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-4 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-[#647876]">Date</span>
                    <strong>{formatDate(date)}</strong>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-[#647876]">Time</span>
                    <strong>
                      {startTime && endTime
                        ? `${startTime}–${endTime}`
                        : "Not selected"}
                    </strong>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-[#647876]">Duration</span>
                    <strong>
                      {durationMinutes > 0 ? `${durationMinutes} minutes` : "—"}
                    </strong>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span className="text-[#647876]">Reservation</span>
                    <strong>Whole resource</strong>
                  </div>
                </div>

                {/* Availability result */}

                <div
                  role="status"
                  className={`mt-5 flex items-center gap-2 rounded-lg p-3 text-xs ${
                    isAvailable
                      ? "bg-[#e2f2eb] text-[#21694f]"
                      : "bg-[#f1f6f4] text-[#526e70]"
                  }`}
                >
                  <Icon name={isAvailable ? "check" : "clock"} size={17} />

                  {isAvailable
                    ? "Resource available for this slot"
                    : checking
                      ? "Checking availability..."
                      : slotError ||
                        (!resource
                          ? "Select a resource"
                          : availabilityLabel(selectedResult))}
                </div>

                <div className="my-5 border-t border-[#dce5e2]" />

                {submitError && (
                  <p
                    role="alert"
                    className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-700"
                  >
                    {submitError}
                  </p>
                )}
                {suggestions.length > 0 && (
                  <div className="mb-4 rounded-lg border border-[#dce5e2] bg-[#f4f8f6] p-3">
                    <p className="text-xs font-semibold text-[#142b2d]">
                      Nearest available slots
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {suggestions.map((slot) => {
                        const start = suggestionDateTime(slot.starts_at);
                        const end = suggestionDateTime(slot.ends_at);
                        return (
                          <button
                            key={slot.starts_at}
                            type="button"
                            onClick={() => {
                              setDate(start.date);
                              setStartTime(start.time);
                              setEndTime(end.time);
                              setSuggestions([]);
                              setSubmitError("");
                            }}
                            className="rounded-lg border border-[#b9ddd0] bg-white px-3 py-2 text-left text-xs font-semibold text-[#0b766e] hover:bg-[#eaf3ef]"
                          >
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
                  className={`${primaryClass} w-full`}
                >
                  {submitting
                    ? "Submitting request..."
                    : "Submit booking request →"}
                </button>

                <button
                  type="button"
                  onClick={() => navigate(backPath)}
                  className="mt-3 w-full rounded-lg border border-[#dce5e2] bg-white px-5 py-3 text-sm font-medium text-[#526e70] hover:bg-[#f4f7f6]"
                >
                  Cancel
                </button>
              </section>

              {/* BOOKING RULES */}

              <section className={cardClass}>
                <h3 className="text-sm font-semibold">Booking rules</h3>

                <div className="mt-4 space-y-3 text-xs text-[#526e70]">
                  <div className="flex items-center gap-2">
                    <Icon name="clock" size={16} />
                    Maximum duration: {rules.max_booking_minutes} minutes
                  </div>

                  <div className="flex items-center gap-2">
                    <Icon name="calendar" size={16} />
                    Book up to {rules.advance_booking_days} days ahead
                  </div>

                  <div className="flex items-center gap-2">
                    <Icon name="check" size={16} />
                    Subject to availability and approval
                  </div>
                </div>
              </section>

              {/* WHAT HAPPENS NEXT */}

              <section className="rounded-xl bg-[#eaf3ef] p-5">
                <div className="flex items-center gap-2">
                  <span className="text-[#0b766e]">
                    <Icon name="help" size={18} />
                  </span>

                  <h3 className="text-sm font-semibold">What happens next?</h3>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#526e70]">
                  Your booking is saved with pending status. It is not confirmed
                  until it is approved by the lab team.
                </p>
              </section>
            </div>
          </fieldset>
        </form>
      )}
    </StudentLayout>
  );
}
