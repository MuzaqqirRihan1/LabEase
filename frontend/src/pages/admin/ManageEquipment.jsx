import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import AdminLayout from "../../layouts/AdminLayout";
import Icon from "../../components/Icon";
import useAuth from "../../hooks/useAuth";

import {
  getAdminEquipment,
  createAdminEquipment,
  updateAdminEquipment,
  updateAdminEquipmentStatus,
} from "../../services/admin.service";

// ================= STYLES =================

const cardClass = "rounded-xl border border-[#dce5e2] bg-white";

const inputClass =
  "rounded-lg border border-[#dce5e2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]";

const primaryClass =
  "rounded-lg bg-[#0b766e] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#095e58] disabled:cursor-not-allowed disabled:opacity-50";

const buttonClass =
  "rounded-lg border border-[#dce5e2] bg-white px-3 py-2 text-xs font-semibold text-[#0b766e] hover:bg-[#eaf3ef] disabled:cursor-not-allowed disabled:opacity-50";

// ================= EQUIPMENT STATUS =================

const statusConfig = {
  bookable: {
    label: "Bookable",
    style: "bg-[#e2f2eb] text-[#21694f]",
  },

  booked: {
    label: "Booked",
    style: "bg-[#fcf2dc] text-[#946817]",
  },

  maintenance: {
    label: "Under maintenance",
    style: "bg-[#fcf2dc] text-[#946817]",
  },

  inactive: {
    label: "Inactive",
    style: "bg-[#eef0f1] text-[#526e70]",
  },
};

// ================= DHAKA TIME HELPERS =================

function toDhakaInput(value) {
  return new Date(new Date(value).getTime() + 6 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16);
}

function defaultTimeWindow() {
  const hour = 60 * 60 * 1000;

  const start = Math.ceil(Date.now() / hour) * hour;

  return {
    start: toDhakaInput(start),
    end: toDhakaInput(start + hour),
  };
}

function toApiWindow(window) {
  const start = new Date(`${window.start}:00+06:00`);

  const end = new Date(`${window.end}:00+06:00`);

  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end.getTime() <= start.getTime()
  ) {
    throw new Error("End time must be after the start time.");
  }

  return {
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
  };
}

function formatDateTime(value) {
  return new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Dhaka",
  });
}

// ================= EQUIPMENT ICON =================

function getEquipmentIcon(name) {
  const value = name.toLowerCase();

  if (
    value.includes("arduino") ||
    value.includes("oscilloscope") ||
    value.includes("multimeter")
  ) {
    return "bolt";
  }

  if (value.includes("raspberry")) {
    return "network";
  }

  return "monitor";
}

// ================= SUMMARY CARD =================

function SummaryCard({ label, value, icon, style, highlighted = false }) {
  return (
    <article
      className={`rounded-xl border p-5 ${
        highlighted
          ? "border-[#bdd8ce] bg-[#eaf3ef]"
          : "border-[#dce5e2] bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-3xl font-bold tracking-tight">{value}</p>

          <p className="mt-2 text-sm text-[#647876]">{label}</p>
        </div>

        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${style}`}
        >
          <Icon name={icon} size={21} />
        </span>
      </div>
    </article>
  );
}

// ================= STATUS BADGE =================

function StatusBadge({ status }) {
  const config = statusConfig[status] || {
    label: "Unknown",
    style: "bg-[#eef0f1] text-[#526e70]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${config.style}`}
    >
      <span className="size-1.5 rounded-full bg-current" />

      {config.label}
    </span>
  );
}

// ================= STOCK INDICATOR =================

function StockIndicator({ equipment }) {
  const total = equipment.total_units;
  const available = equipment.available_units;

  const percentage =
    total > 0 ? Math.min(100, Math.max(0, (available / total) * 100)) : 0;

  return (
    <div className="min-w-[100px]">
      <p className="whitespace-nowrap text-xs text-[#647876]">
        <strong
          className={`text-sm ${
            available > 0 ? "text-[#21694f]" : "text-[#526e70]"
          }`}
        >
          {available}
        </strong>
        {" of "}
        {total} free
      </p>

      <div
        role="progressbar"
        aria-label={`Available stock for ${equipment.name}`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={available}
        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e3e9e7]"
      >
        <div
          className="h-full rounded-full bg-[#0b766e] transition-all"
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>
    </div>
  );
}

// ================= ADD / EDIT EQUIPMENT DIALOG =================

function EquipmentFormDialog({ equipment, saving, onClose, onSave }) {
  const dialogRef = useRef(null);

  const isEditing = Boolean(equipment);

  const [form, setForm] = useState({
    name: equipment?.name || "",
    description: equipment?.description || "",
    location: equipment?.location || "",
  });

  const [error, setError] = useState("");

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

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setError("");

    if (!form.name.trim()) {
      setError("Equipment name is required.");
      return;
    }

    if (!form.location.trim()) {
      setError("Storage location is required.");
      return;
    }

    try {
      await onSave({
        name: form.name.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
      });
    } catch (error) {
      setError(error.message || "Unable to save equipment.");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="equipment-dialog-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!saving) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90vh] w-11/12 max-w-lg overflow-y-auto rounded-2xl border border-[#dce5e2] bg-white p-6 text-[#142b2d] shadow-2xl backdrop:bg-black/40"
    >
      {/* Dialog heading */}

      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex rounded-lg bg-[#eaf3ef] p-3 text-[#0b766e]">
            <Icon name="monitor" size={24} />
          </span>

          <h3
            id="equipment-dialog-title"
            className="mt-4 text-xl font-semibold"
          >
            {isEditing ? "Edit equipment" : "Add equipment"}
          </h3>

          <p className="mt-2 text-sm text-[#647876]">
            {isEditing
              ? "Update equipment information and storage location."
              : "Register a new equipment unit in the campus inventory."}
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          aria-label="Close dialog"
          onClick={onClose}
          className="text-2xl text-[#647876] disabled:opacity-50"
        >
          ×
        </button>
      </div>

      {/* Equipment form */}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="equipment-name"
            className="mb-2 block text-sm font-medium"
          >
            Equipment name
          </label>

          <input
            id="equipment-name"
            type="text"
            autoFocus
            required
            maxLength={150}
            disabled={saving}
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            placeholder="e.g. Digital Multimeter 01"
            className={`${inputClass} w-full`}
          />
        </div>

        <div>
          <label
            htmlFor="equipment-location"
            className="mb-2 block text-sm font-medium"
          >
            Room / Storage location
          </label>

          <input
            id="equipment-location"
            type="text"
            required
            maxLength={150}
            disabled={saving}
            value={form.location}
            onChange={(event) => updateField("location", event.target.value)}
            placeholder="e.g. Electronics Lab"
            className={`${inputClass} w-full`}
          />
        </div>

        <div>
          <label
            htmlFor="equipment-description"
            className="mb-2 block text-sm font-medium"
          >
            Description
          </label>

          <textarea
            id="equipment-description"
            rows={4}
            maxLength={2000}
            disabled={saving}
            value={form.description}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="Describe the equipment and its usage..."
            className={`${inputClass} w-full resize-y`}
          />
        </div>

        <div className="rounded-lg bg-[#eaf3ef] p-4 text-xs leading-relaxed text-[#21694f]">
          Each equipment record represents one individually reservable unit.
          {!isEditing && " New equipment is active by default."}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-[#dce5e2] pt-5">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className={`${buttonClass} px-5 py-3`}
          >
            Cancel
          </button>

          <button type="submit" disabled={saving} className={primaryClass}>
            {saving
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Add equipment"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

// ================= EQUIPMENT INVENTORY ROW =================

function EquipmentRow({
  equipment,
  busy,
  onEdit,
  onToggleStatus,
  onViewBookings,
}) {
  return (
    <tr className="border-b border-[#dce5e2] transition hover:bg-[#f4f7f6]">
      {/* Equipment name */}

      <td className="px-5 py-5">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#eaf3ef] text-[#0b766e]">
            <Icon name={getEquipmentIcon(equipment.name)} size={22} />
          </span>

          <div className="min-w-0">
            <p className="text-sm font-semibold">{equipment.name}</p>

            <p className="mt-1 max-w-xs break-words text-xs leading-relaxed text-[#647876]">
              {equipment.description || "No description provided."}
            </p>
          </div>
        </div>
      </td>

      {/* Storage location */}

      <td className="px-4 py-5 text-sm">
        {equipment.location || "Not specified"}
      </td>

      {/* Available stock */}

      <td className="px-4 py-5">
        <StockIndicator equipment={equipment} />
      </td>

      {/* Status */}

      <td className="px-4 py-5">
        <StatusBadge status={equipment.status} />
      </td>

      {/* Upcoming reservations */}

      <td className="px-4 py-5 text-center text-sm font-medium">
        {equipment.upcoming_bookings}
      </td>

      {/* Actions */}

      <td className="px-5 py-5">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            title="View equipment bookings"
            aria-label={`View bookings for ${equipment.name}`}
            onClick={() => onViewBookings(equipment)}
            className={buttonClass}
          >
            <Icon name="calendar" size={17} />
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => onEdit(equipment)}
            className={buttonClass}
          >
            Edit
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => onToggleStatus(equipment)}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
              equipment.is_active
                ? "border-red-200 text-red-700 hover:bg-red-50"
                : "border-[#bdd8ce] text-[#0b766e] hover:bg-[#eaf3ef]"
            }`}
          >
            {equipment.is_active ? "Deactivate" : "Activate"}
          </button>
        </div>
      </td>
    </tr>
  );
}

// ================= MAIN EQUIPMENT MANAGEMENT PAGE =================

export default function ManageEquipment() {
  const { token } = useAuth();

  const navigate = useNavigate();

  const [equipment, setEquipment] = useState([]);

  const [summary, setSummary] = useState(null);

  const [availabilityWindow, setAvailabilityWindow] = useState(null);

  const [timeWindow, setTimeWindow] = useState(defaultTimeWindow);

  const [appliedWindow, setAppliedWindow] = useState(() =>
    toApiWindow(timeWindow),
  );

  const [windowError, setWindowError] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [retry, setRetry] = useState(0);
  const [editor, setEditor] = useState(null);

  const actionLock = useRef(false);

  const busy = loading || saving;

  // ================= FETCH EQUIPMENT =================

  useEffect(() => {
    const controller = new AbortController();

    async function loadEquipment() {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminEquipment(
          token,
          appliedWindow,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setEquipment(data.equipment);
          setSummary(data.summary);

          setAvailabilityWindow(data.availability_window);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message || "Unable to load equipment.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadEquipment();

    return () => controller.abort();
  }, [token, appliedWindow, retry]);

  // ================= FILTER EQUIPMENT =================

  const filteredEquipment = equipment
    .filter((item) => {
      const searchableText = `
        ${item.name}
        ${item.location || ""}
        ${item.description || ""}
      `.toLowerCase();

      const matchesSearch = searchableText.includes(
        search.trim().toLowerCase(),
      );

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  // ================= AVAILABILITY CONTROLS =================

  function updateTimeWindow(field, value) {
    setTimeWindow((previous) => ({
      ...previous,
      [field]: value,
    }));

    setWindowError("");
  }

  function checkAvailability(event) {
    event.preventDefault();

    setWindowError("");

    try {
      const window = toApiWindow(timeWindow);

      setLoading(true);
      setAppliedWindow(window);
    } catch (error) {
      setWindowError(error.message);
    }
  }

  function resetTimeWindow() {
    const window = defaultTimeWindow();

    setTimeWindow(window);
    setWindowError("");
    setLoading(true);
    setAppliedWindow(toApiWindow(window));
  }

  function refreshEquipment() {
    setLoading(true);
    setRetry((previous) => previous + 1);
  }

  function displayCount(value) {
    return loading || error ? "—" : (value ?? 0);
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  // ================= OPEN ADD / EDIT DIALOG =================

  function openAddDialog() {
    setNotice("");
    setActionError("");
    setEditor({ equipment: null });
  }

  function openEditDialog(item) {
    setNotice("");
    setActionError("");
    setEditor({ equipment: item });
  }

  function closeDialog() {
    if (!actionLock.current) {
      setEditor(null);
    }
  }

  // ================= SAVE EQUIPMENT =================

  async function saveEquipment(equipmentData) {
    if (actionLock.current) return;

    actionLock.current = true;

    setSaving(true);
    setNotice("");
    setActionError("");

    try {
      const updatedEquipment = editor?.equipment
        ? await updateAdminEquipment(token, editor.equipment.id, equipmentData)
        : await createAdminEquipment(token, equipmentData);

      if (
        !updatedEquipment?.id ||
        updatedEquipment.resource_type !== "equipment"
      ) {
        throw new Error(
          "Unable to verify the saved equipment. Refresh before retrying.",
        );
      }

      setNotice(
        editor?.equipment
          ? `${updatedEquipment.name} updated successfully.`
          : `${updatedEquipment.name} added successfully.`,
      );

      setEditor(null);
      resetFilters();
      refreshEquipment();
    } finally {
      actionLock.current = false;
      setSaving(false);
    }
  }

  // ================= ACTIVATE / DEACTIVATE =================

  async function toggleEquipmentStatus(item) {
    if (actionLock.current) return;

    const newStatus = !item.is_active;

    const confirmed = window.confirm(
      newStatus
        ? `Activate ${item.name}?`
        : `Deactivate ${item.name}? Students will no longer be able to reserve this equipment.`,
    );

    if (!confirmed) return;

    actionLock.current = true;

    setSaving(true);
    setNotice("");
    setActionError("");

    try {
      const updatedEquipment = await updateAdminEquipmentStatus(
        token,
        item.id,
        newStatus,
      );

      if (
        String(updatedEquipment?.id) !== String(item.id) ||
        updatedEquipment?.is_active !== newStatus
      ) {
        throw new Error("Unable to verify the equipment status.");
      }

      setNotice(
        `${item.name} ${newStatus ? "activated" : "deactivated"} successfully.`,
      );

      refreshEquipment();
    } catch (error) {
      setActionError(error.message || "Unable to change equipment status.");
    } finally {
      actionLock.current = false;
      setSaving(false);
    }
  }

  // ================= VIEW EQUIPMENT BOOKINGS =================

  function viewEquipmentBookings(item) {
    navigate(`/admin/bookings?resource_id=${encodeURIComponent(item.id)}`);
  }

  // ================= PAGE CONTENT =================

  return (
    <AdminLayout pageTitle="Equipment Management">
      {/* ================= PAGE HEADING ================= */}

      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            Equipment Management
          </h2>

          <p className="mt-2 text-sm text-[#647876]">
            Manage equipment stock, storage locations, and booking access.
          </p>
        </div>

        <button
          type="button"
          disabled={busy || Boolean(error)}
          onClick={openAddDialog}
          className={`${primaryClass} inline-flex items-center gap-2`}
        >
          <Icon name="plus" size={18} />
          Add equipment
        </button>
      </section>

      {/* ================= SUCCESS NOTICE ================= */}

      {notice && (
        <div
          role="status"
          className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-[#b9ddd0] bg-[#e2f2eb] p-4 text-sm text-[#21694f]"
        >
          <p>{notice}</p>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
            className="text-xl"
          >
            ×
          </button>
        </div>
      )}

      {/* ================= ACTION ERROR ================= */}

      {actionError && (
        <div
          role="alert"
          className="mt-6 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <p>{actionError}</p>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setActionError("")}
            className="text-xl"
          >
            ×
          </button>
        </div>
      )}

      {/* ================= SUMMARY CARDS ================= */}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total units"
          value={displayCount(summary?.total_units)}
          icon="monitor"
          style="bg-[#dcefe6] text-[#0b766e]"
          highlighted
        />

        <SummaryCard
          label="Active units"
          value={displayCount(summary?.active_units)}
          icon="bolt"
          style="bg-[#eee9f5] text-[#766498]"
        />

        <SummaryCard
          label="Units free at shown time"
          value={displayCount(summary?.free_units)}
          icon="calendar"
          style="bg-[#e7eef9] text-[#32657d]"
        />

        <SummaryCard
          label="Under maintenance"
          value={displayCount(summary?.under_maintenance)}
          icon="clock"
          style="bg-[#fcf2dc] text-[#946817]"
        />
      </section>

      {/* ================= TIME WINDOW FILTER ================= */}

      <section className={`${cardClass} mt-6 p-5`}>
        <h3 className="text-sm font-semibold">Check equipment availability</h3>

        <p className="mt-1 text-xs text-[#647876]">
          Select a time interval. All times use Dhaka time (UTC+06:00).
        </p>

        <form
          onSubmit={checkAvailability}
          className="mt-4 flex flex-wrap items-end gap-4"
        >
          <div className="min-w-0 flex-1 basis-52">
            <label
              htmlFor="equipment-start"
              className="mb-2 block text-xs font-semibold"
            >
              Start date and time
            </label>

            <input
              id="equipment-start"
              type="datetime-local"
              required
              disabled={busy}
              value={timeWindow.start}
              onChange={(event) =>
                updateTimeWindow("start", event.target.value)
              }
              className={`${inputClass} w-full`}
            />
          </div>

          <div className="min-w-0 flex-1 basis-52">
            <label
              htmlFor="equipment-end"
              className="mb-2 block text-xs font-semibold"
            >
              End date and time
            </label>

            <input
              id="equipment-end"
              type="datetime-local"
              required
              disabled={busy}
              value={timeWindow.end}
              onChange={(event) => updateTimeWindow("end", event.target.value)}
              className={`${inputClass} w-full`}
            />
          </div>

          <button type="submit" disabled={busy} className={primaryClass}>
            Check availability
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={resetTimeWindow}
            className={`${buttonClass} py-3`}
          >
            Reset time
          </button>
        </form>

        {windowError && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {windowError}
          </p>
        )}
      </section>

      {/* ================= EQUIPMENT INVENTORY ================= */}

      <section className={`${cardClass} mt-6 overflow-hidden`}>
        {/* Inventory heading */}

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h3 className="text-xl font-semibold">Equipment inventory</h3>

            {!loading && !error && availabilityWindow && (
              <div className="mt-2 flex items-start gap-2 text-xs text-[#647876]">
                <span className="text-[#0b766e]">
                  <Icon name="clock" size={15} />
                </span>

                <span>
                  Availability for{" "}
                  {formatDateTime(availabilityWindow.starts_at)}
                  {" – "}
                  {formatDateTime(availabilityWindow.ends_at)}
                </span>
              </div>
            )}
          </div>

          {/* Search and status filter */}

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#647876]">
                <Icon name="search" size={17} />
              </span>

              <input
                type="search"
                aria-label="Search equipment"
                placeholder="Search by name or room"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className={`${inputClass} w-full pl-10 sm:w-60`}
              />
            </div>

            <select
              aria-label="Filter equipment status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={inputClass}
            >
              <option value="all">All statuses</option>

              <option value="bookable">Bookable</option>

              <option value="booked">Booked</option>

              <option value="maintenance">Under maintenance</option>

              <option value="inactive">Inactive</option>
            </select>

            <button
              type="button"
              disabled={busy}
              onClick={refreshEquipment}
              className={buttonClass}
            >
              Refresh
            </button>
          </div>
        </div>

        {/* ================= LOADING STATE ================= */}

        {loading && (
          <div
            role="status"
            className="border-t border-[#dce5e2] p-12 text-center"
          >
            <div className="mx-auto size-9 animate-spin rounded-full border-4 border-[#d5f3e7] border-t-[#0b766e]" />

            <p className="mt-4 text-sm text-[#647876]">
              Loading equipment inventory...
            </p>
          </div>
        )}

        {/* ================= ERROR STATE ================= */}

        {!loading && error && (
          <div
            role="alert"
            className="m-5 rounded-lg border border-red-200 bg-red-50 p-5 text-red-700"
          >
            <p className="font-semibold">Unable to retrieve equipment</p>

            <p className="mt-2 text-sm">{error}</p>

            <button
              type="button"
              onClick={refreshEquipment}
              className={`${buttonClass} mt-4`}
            >
              Try again
            </button>
          </div>
        )}

        {/* ================= EMPTY STATE ================= */}

        {!loading && !error && filteredEquipment.length === 0 && (
          <div className="border-t border-[#dce5e2] p-12 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-xl bg-[#eaf3ef] text-[#0b766e]">
              <Icon name="monitor" size={26} />
            </span>

            <h4 className="mt-4 font-semibold">
              {equipment.length === 0
                ? "No equipment yet"
                : "No matching equipment"}
            </h4>

            <p className="mt-2 text-sm text-[#647876]">
              {equipment.length === 0
                ? "Register equipment to get started."
                : "Try another search or reset your filters."}
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={equipment.length === 0 ? openAddDialog : resetFilters}
              className={`${buttonClass} mt-5`}
            >
              {equipment.length === 0 ? "Add equipment" : "Reset filters"}
            </button>
          </div>
        )}

        {/* ================= EQUIPMENT TABLE ================= */}

        {!loading && !error && filteredEquipment.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="border-y border-[#dce5e2] bg-[#f4f7f6] text-[11px] font-semibold uppercase tracking-wide text-[#526e70]">
                <tr>
                  <th scope="col" className="px-5 py-4">
                    Equipment
                  </th>

                  <th scope="col" className="px-4 py-4">
                    Room / Location
                  </th>

                  <th scope="col" className="px-4 py-4">
                    Stock
                  </th>

                  <th scope="col" className="px-4 py-4">
                    Status
                  </th>

                  <th scope="col" className="px-4 py-4 text-center">
                    Upcoming bookings
                  </th>

                  <th scope="col" className="px-5 py-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredEquipment.map((item) => (
                  <EquipmentRow
                    key={item.id}
                    equipment={item}
                    busy={busy}
                    onEdit={openEditDialog}
                    onToggleStatus={toggleEquipmentStatus}
                    onViewBookings={viewEquipmentBookings}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ================= INVENTORY FOOTER ================= */}

        {!loading && !error && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-[#647876]">
            <span>
              Showing {filteredEquipment.length} of {equipment.length} equipment
              records
            </span>

            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[#0b766e] hover:underline"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {/* ================= EQUIPMENT INFORMATION ================= */}

      <div className="mt-5 flex items-start gap-3 rounded-lg bg-[#eaf3ef] p-4">
        <span className="text-[#0b766e]">
          <Icon name="help" size={19} />
        </span>

        <div>
          <h4 className="text-sm font-semibold">Equipment booking access</h4>

          <p className="mt-2 text-xs leading-relaxed text-[#647876]">
            Each equipment record represents one unit. Availability is
            calculated for the selected time interval. Equipment with active or
            upcoming reservations cannot be deactivated.
          </p>
        </div>
      </div>

      {/* ================= ADD / EDIT DIALOG ================= */}

      {editor && (
        <EquipmentFormDialog
          key={editor.equipment?.id || "new"}
          equipment={editor.equipment}
          saving={saving}
          onClose={closeDialog}
          onSave={saveEquipment}
        />
      )}
    </AdminLayout>
  );
}
