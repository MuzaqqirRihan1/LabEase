import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import AdminLayout from "../../layouts/AdminLayout";
import Icon from "../../components/Icon";
import useAuth from "../../hooks/useAuth";

import {
  getAdminLabs,
  createLab,
  updateLab,
  updateLabStatus,
} from "../../services/admin.service";

// ================= STYLES =================

const cardClass = "rounded-xl border border-[#dce5e2] bg-white";

const inputClass =
  "w-full rounded-lg border border-[#dce5e2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0b766e] focus:ring-2 focus:ring-[#d5f3e7]";

const primaryClass =
  "rounded-lg bg-[#0b766e] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#095e58] disabled:cursor-not-allowed disabled:opacity-50";

const buttonClass =
  "rounded-lg border border-[#dce5e2] bg-white px-3 py-2 text-xs font-semibold text-[#0b766e] transition hover:bg-[#eaf3ef] disabled:cursor-not-allowed disabled:opacity-50";

// ================= LAB STATUS CONFIGURATION =================

const statusConfig = {
  bookable: {
    label: "Bookable",
    style: "bg-[#e2f2eb] text-[#21694f]",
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

// ================= LAB ICON =================

function getLabIcon(name) {
  const value = name.toLowerCase();

  if (value.includes("computer") || value.includes("programming")) {
    return "monitor";
  }

  if (value.includes("network")) {
    return "network";
  }

  if (value.includes("electronics")) {
    return "bolt";
  }

  return "building";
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
      <div className="flex items-start justify-between gap-4">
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

// ================= ADD / EDIT LAB DIALOG =================

function LabFormDialog({ lab, saving, onClose, onSave }) {
  const dialogRef = useRef(null);

  const isEditing = Boolean(lab);

  const [form, setForm] = useState({
    name: lab?.name || "",
    description: lab?.description || "",
    location: lab?.location || "",
    capacity: lab?.capacity ? String(lab.capacity) : "",
  });

  const [error, setError] = useState("");

  // Open the native browser dialog.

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

  // ================= SUBMIT FORM =================

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setError("");

    const capacity = Number(form.capacity);

    if (!form.name.trim()) {
      setError("Laboratory name is required.");
      return;
    }

    if (!form.location.trim()) {
      setError("Laboratory location is required.");
      return;
    }

    if (!Number.isInteger(capacity) || capacity <= 0 || capacity > 2147483647) {
      setError("Capacity must be a positive integer.");
      return;
    }

    const labData = {
      name: form.name.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      capacity,
    };

    try {
      await onSave(labData);
    } catch (error) {
      setError(error.message || "Unable to save laboratory.");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="lab-dialog-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!saving) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90vh] w-11/12 max-w-lg overflow-y-auto rounded-2xl border border-[#dce5e2] bg-white p-6 text-[#142b2d] shadow-2xl backdrop:bg-black/40"
    >
      {/* ================= DIALOG HEADER ================= */}

      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex rounded-lg bg-[#eaf3ef] p-3 text-[#0b766e]">
            <Icon name="building" size={23} />
          </span>

          <h3 id="lab-dialog-title" className="mt-4 text-xl font-semibold">
            {isEditing ? "Edit laboratory" : "Add laboratory"}
          </h3>

          <p className="mt-2 text-sm text-[#647876]">
            {isEditing
              ? "Update laboratory information and seating capacity."
              : "Register a new laboratory in the campus inventory."}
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

      {/* ================= LAB FORM ================= */}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {/* Laboratory Name */}

        <div>
          <label htmlFor="lab-name" className="mb-2 block text-sm font-medium">
            Laboratory name
          </label>

          <input
            id="lab-name"
            type="text"
            autoFocus
            required
            maxLength={150}
            disabled={saving}
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            placeholder="e.g. Robotics Lab"
            className={inputClass}
          />
        </div>

        {/* Location and Capacity */}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="lab-location"
              className="mb-2 block text-sm font-medium"
            >
              Room / Location
            </label>

            <input
              id="lab-location"
              type="text"
              required
              maxLength={150}
              disabled={saving}
              value={form.location}
              onChange={(event) => updateField("location", event.target.value)}
              placeholder="e.g. AB4-408"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="lab-capacity"
              className="mb-2 block text-sm font-medium"
            >
              Seating capacity
            </label>

            <input
              id="lab-capacity"
              type="number"
              required
              min="1"
              max="2147483647"
              step="1"
              disabled={saving}
              value={form.capacity}
              onChange={(event) => updateField("capacity", event.target.value)}
              placeholder="e.g. 30"
              className={inputClass}
            />
          </div>
        </div>

        {/* Description */}

        <div>
          <label
            htmlFor="lab-description"
            className="mb-2 block text-sm font-medium"
          >
            Description
          </label>

          <textarea
            id="lab-description"
            rows={4}
            maxLength={2000}
            disabled={saving}
            value={form.description}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="Describe the laboratory and its facilities..."
            className={`${inputClass} resize-y`}
          />
        </div>

        {/* Information */}

        {!isEditing && (
          <div className="rounded-lg bg-[#eaf3ef] p-4 text-xs leading-relaxed text-[#21694f]">
            New laboratories are active by default. Students will be able to
            find them in Browse Labs.
          </div>
        )}

        {/* Error Message */}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Form Actions */}

        <div className="flex flex-wrap justify-end gap-3 border-t border-[#dce5e2] pt-5">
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
                : "Add laboratory"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

// ================= LAB INVENTORY ROW =================

function LabRow({ lab, busy, onEdit, onToggleStatus, onViewBookings }) {
  return (
    <tr className="border-b border-[#dce5e2] transition hover:bg-[#f4f7f6]">
      {/* Laboratory Name */}

      <td className="px-5 py-5">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#eaf3ef] text-[#0b766e]">
            <Icon name={getLabIcon(lab.name)} size={22} />
          </span>

          <div className="min-w-0">
            <p className="text-sm font-semibold">{lab.name}</p>

            <p className="mt-1 max-w-xs break-words text-xs leading-relaxed text-[#647876]">
              {lab.description || "No description provided."}
            </p>
          </div>
        </div>
      </td>

      {/* Room / Location */}

      <td className="px-4 py-5 text-sm">{lab.location || "Not specified"}</td>

      {/* Capacity */}

      <td className="whitespace-nowrap px-4 py-5 text-sm">
        {lab.capacity ?? "—"} seats
      </td>

      {/* Status */}

      <td className="px-4 py-5">
        <StatusBadge status={lab.status} />
      </td>

      {/* Upcoming Bookings */}

      <td className="px-4 py-5 text-center text-sm font-medium">
        {lab.upcoming_bookings}
      </td>

      {/* Actions */}

      <td className="px-5 py-5">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            title="View laboratory bookings"
            aria-label={`View bookings for ${lab.name}`}
            onClick={() => onViewBookings(lab)}
            className={buttonClass}
          >
            <Icon name="calendar" size={17} />
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => onEdit(lab)}
            className={buttonClass}
          >
            Edit
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => onToggleStatus(lab)}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
              lab.is_active
                ? "border-red-200 text-red-700 hover:bg-red-50"
                : "border-[#bdd8ce] text-[#0b766e] hover:bg-[#eaf3ef]"
            }`}
          >
            {lab.is_active ? "Deactivate" : "Activate"}
          </button>
        </div>
      </td>
    </tr>
  );
}

// ================= MANAGE LABS PAGE =================

export default function ManageLabs() {
  const { token } = useAuth();

  const navigate = useNavigate();

  const [labs, setLabs] = useState([]);

  const [summary, setSummary] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [notice, setNotice] = useState("");

  const [actionError, setActionError] = useState("");

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [retry, setRetry] = useState(0);

  const [editor, setEditor] = useState(null);

  const [saving, setSaving] = useState(false);

  const actionLock = useRef(false);

  // ================= RETRIEVE LABORATORIES =================

  useEffect(() => {
    const controller = new AbortController();

    async function loadLabs() {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminLabs(token, controller.signal);

        if (!controller.signal.aborted) {
          setLabs(data.labs);
          setSummary(data.summary);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message || "Unable to load laboratories.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadLabs();

    return () => controller.abort();
  }, [token, retry]);

  // ================= FILTER LABORATORIES =================

  const filteredLabs = labs.filter((lab) => {
    const searchableText = `
      ${lab.name}
      ${lab.location || ""}
      ${lab.description || ""}
    `.toLowerCase();

    const matchesSearch = searchableText.includes(search.trim().toLowerCase());

    const matchesStatus = statusFilter === "all" || lab.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const sortedLabs = [...filteredLabs].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  // ================= EVENT HANDLERS =================

  function refreshLabs() {
    setLoading(true);
    setRetry((previous) => previous + 1);
  }

  function displayCount(value) {
    return loading || error ? "—" : (value ?? 0);
  }

  function openAddDialog() {
    setNotice("");
    setActionError("");

    setEditor({
      lab: null,
    });
  }

  function openEditDialog(lab) {
    setNotice("");
    setActionError("");

    setEditor({
      lab,
    });
  }

  function closeDialog() {
    if (!actionLock.current) {
      setEditor(null);
    }
  }

  // ================= SAVE LABORATORY =================

  async function saveLaboratory(labData) {
    if (actionLock.current) return;

    actionLock.current = true;

    setSaving(true);
    setActionError("");
    setNotice("");

    try {
      const updatedLab = editor?.lab
        ? await updateLab(token, editor.lab.id, labData)
        : await createLab(token, labData);

      if (!updatedLab?.id || updatedLab.resource_type !== "lab") {
        throw new Error(
          "Unable to verify the saved laboratory. Refresh before retrying.",
        );
      }

      setNotice(
        editor?.lab
          ? `${updatedLab.name} updated successfully.`
          : `${updatedLab.name} added successfully.`,
      );

      setEditor(null);
      setSearch("");
      setStatusFilter("all");

      refreshLabs();
    } finally {
      actionLock.current = false;
      setSaving(false);
    }
  }

  // ================= ACTIVATE / DEACTIVATE =================

  async function toggleLabStatus(lab) {
    if (actionLock.current) return;

    const newStatus = !lab.is_active;

    const confirmed = window.confirm(
      newStatus
        ? `Activate ${lab.name}?`
        : `Deactivate ${lab.name}? Students will no longer be able to book this laboratory.`,
    );

    if (!confirmed) return;

    actionLock.current = true;

    setSaving(true);
    setActionError("");
    setNotice("");

    try {
      const updatedLab = await updateLabStatus(token, lab.id, newStatus);

      if (
        String(updatedLab?.id) !== String(lab.id) ||
        updatedLab?.is_active !== newStatus
      ) {
        throw new Error("Unable to verify the status change. Please refresh.");
      }

      setNotice(
        `${lab.name} ${newStatus ? "activated" : "deactivated"} successfully.`,
      );

      refreshLabs();
    } catch (error) {
      setActionError(error.message || "Unable to update laboratory status.");
    } finally {
      actionLock.current = false;
      setSaving(false);
    }
  }

  function viewLabBookings(lab) {
    navigate(`/admin/bookings?resource_id=${encodeURIComponent(lab.id)}`);
  }

  function resetFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  const busy = saving || loading;

  // ================= PAGE CONTENT =================

  return (
    <AdminLayout pageTitle="Lab Management">
      {/* ================= PAGE HEADING ================= */}

      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Lab Management</h2>

          <p className="mt-2 text-sm text-[#647876]">
            Manage campus labs, seating capacity, and booking access.
          </p>
        </div>

        <button
          type="button"
          disabled={busy || Boolean(error)}
          onClick={openAddDialog}
          className={`${primaryClass} inline-flex items-center gap-2`}
        >
          <Icon name="plus" size={18} />
          Add lab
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
          label="Total labs"
          value={displayCount(summary?.total_labs)}
          icon="building"
          style="bg-[#dcefe6] text-[#0b766e]"
          highlighted
        />

        <SummaryCard
          label="Bookable labs"
          value={displayCount(summary?.bookable_labs)}
          icon="calendar"
          style="bg-[#e7eef9] text-[#32657d]"
        />

        <SummaryCard
          label="Under maintenance"
          value={displayCount(summary?.under_maintenance)}
          icon="clock"
          style="bg-[#fcf2dc] text-[#946817]"
        />

        <SummaryCard
          label="Total seats"
          value={displayCount(summary?.total_seats)}
          icon="users"
          style="bg-[#eee9f5] text-[#766498]"
        />
      </section>

      {/* ================= LAB INVENTORY ================= */}

      <section className={`${cardClass} mt-6 overflow-hidden`}>
        {/* Inventory Header */}

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h3 className="text-xl font-semibold">Lab inventory</h3>

            <p className="mt-1 text-xs text-[#647876]">
              Campus laboratory records
            </p>
          </div>

          {/* Search and Filters */}

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#647876]">
                <Icon name="search" size={17} />
              </span>

              <input
                type="search"
                aria-label="Search laboratories"
                placeholder="Search by name or room"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className={`${inputClass} sm:w-60 pl-10`}
              />
            </div>

            <select
              aria-label="Filter laboratory status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={`${inputClass} w-auto`}
            >
              <option value="all">All statuses</option>

              <option value="bookable">Bookable</option>

              <option value="maintenance">Under maintenance</option>

              <option value="inactive">Inactive</option>
            </select>

            <button
              type="button"
              disabled={busy}
              onClick={refreshLabs}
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
              Loading laboratory inventory...
            </p>
          </div>
        )}

        {/* ================= ERROR STATE ================= */}

        {!loading && error && (
          <div
            role="alert"
            className="m-5 rounded-lg border border-red-200 bg-red-50 p-5 text-red-700"
          >
            <p className="font-semibold">Unable to retrieve laboratories</p>

            <p className="mt-2 text-sm">{error}</p>

            <button
              type="button"
              onClick={refreshLabs}
              className={`${buttonClass} mt-4`}
            >
              Try again
            </button>
          </div>
        )}

        {/* ================= EMPTY STATE ================= */}

        {!loading && !error && sortedLabs.length === 0 && (
          <div className="border-t border-[#dce5e2] p-12 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-xl bg-[#eaf3ef] text-[#0b766e]">
              <Icon name="building" size={26} />
            </span>

            <h4 className="mt-4 font-semibold">
              {labs.length === 0
                ? "No laboratories yet"
                : "No matching laboratories"}
            </h4>

            <p className="mt-2 text-sm text-[#647876]">
              {labs.length === 0
                ? "Add a laboratory to get started."
                : "Try another search or reset your filters."}
            </p>

            <button
              type="button"
              disabled={busy}
              onClick={labs.length === 0 ? openAddDialog : resetFilters}
              className={`${buttonClass} mt-5`}
            >
              {labs.length === 0 ? "Add lab" : "Reset filters"}
            </button>
          </div>
        )}

        {/* ================= INVENTORY TABLE ================= */}

        {!loading && !error && sortedLabs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left">
              <thead className="border-y border-[#dce5e2] bg-[#f4f7f6] text-[11px] font-semibold uppercase tracking-wide text-[#526e70]">
                <tr>
                  <th scope="col" className="px-5 py-4">
                    Lab name
                  </th>

                  <th scope="col" className="px-4 py-4">
                    Room / Location
                  </th>

                  <th scope="col" className="px-4 py-4">
                    Capacity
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
                {sortedLabs.map((lab) => (
                  <LabRow
                    key={lab.id}
                    lab={lab}
                    busy={busy}
                    onEdit={openEditDialog}
                    onToggleStatus={toggleLabStatus}
                    onViewBookings={viewLabBookings}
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
              Showing {sortedLabs.length} of {labs.length} labs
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

      {/* ================= BOOKING ACCESS NOTICE ================= */}

      <div className="mt-5 rounded-lg bg-[#eaf3ef] p-4">
        <div className="flex items-start gap-3">
          <span className="text-[#0b766e]">
            <Icon name="help" size={19} />
          </span>

          <div>
            <h4 className="text-sm font-semibold">Laboratory booking access</h4>

            <p className="mt-2 text-xs leading-relaxed text-[#647876]">
              Bookable laboratories accept new reservation requests, subject to
              availability. Laboratories with active or upcoming reservations
              cannot be deactivated. Existing booking history is preserved.
            </p>
          </div>
        </div>
      </div>

      {/* ================= ADD / EDIT DIALOG ================= */}

      {editor && (
        <LabFormDialog
          key={editor.lab?.id || "new"}
          lab={editor.lab}
          saving={saving}
          onClose={closeDialog}
          onSave={saveLaboratory}
        />
      )}
    </AdminLayout>
  );
}
