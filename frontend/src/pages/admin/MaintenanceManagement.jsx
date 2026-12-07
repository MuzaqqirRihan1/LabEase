import { useState, useEffect, useCallback, useMemo } from "react";

import AdminLayout from "../../layouts/AdminLayout";
import Icon from "../../components/Icon";
import useAuth from "../../hooks/useAuth";

import {
  getAdminMaintenance,
  createAdminMaintenance,
  updateAdminMaintenance,
  updateAdminMaintenanceStatus,
} from "../../services/maintenance.service";

import { getAdminLabs, getAdminEquipment } from "../../services/admin.service";

// ================= CONSTANTS =================

const EMPTY_FORM = {
  resource_id: "",
  reason: "",
  starts_at: "",
  ends_at: "",
};

const STATUS_LABELS = {
  scheduled: "Scheduled",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

// ================= TIMEZONE HELPERS =================

// Display timestamps using Dhaka timezone.

function formatDhakaDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return (
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date) + " (Dhaka)"
  );
}

// Convert an existing timestamp to datetime-local
// using Dhaka time.

function toDhakaInput(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}

// datetime-local values are interpreted as Dhaka time.

function toDhakaTimestamp(value) {
  return `${value}:00+06:00`;
}

// ================= RESOURCE HELPERS =================

function normalizeResource(item, fallbackType) {
  const id = item.resource_id ?? item.id;

  if (id === undefined || id === null) return null;

  return {
    id: String(id),
    name:
      item.resource_name ||
      item.name ||
      item.lab_name ||
      item.equipment_name ||
      `Resource #${id}`,
    resource_type: item.resource_type || fallbackType,
    location: item.location || "",
  };
}

function getStatusClass(status) {
  const styles = {
    scheduled: "bg-blue-50 text-blue-700 border-blue-200",
    in_progress: "bg-amber-50 text-amber-700 border-amber-200",
    completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    cancelled: "bg-gray-100 text-gray-600 border-gray-200",
  };

  return styles[status] || styles.cancelled;
}

// ================= MAIN COMPONENT =================

export default function MaintenanceManagement() {
  const { token } = useAuth();

  // ================= STATE =================

  const [records, setRecords] = useState([]);
  const [resources, setResources] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [actionId, setActionId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);

  // ================= LOAD DATA =================

  const loadData = useCallback(
    async (signal, showLoading = true) => {
      if (!token) return;

      if (showLoading) {
        setLoading(true);
      }

      setError("");

      try {
        const [maintenanceRecords, labsData, equipmentData] = await Promise.all(
          [
            getAdminMaintenance(token, {}, signal),
            getAdminLabs(token, signal),
            getAdminEquipment(token, null, signal),
          ],
        );

        setRecords(maintenanceRecords);

        const combinedResources = [
          ...(labsData.labs || []).map((item) =>
            normalizeResource(item, "Lab"),
          ),

          ...(equipmentData.equipment || []).map((item) =>
            normalizeResource(item, "Equipment"),
          ),
        ].filter(Boolean);

        // Avoid duplicate resource IDs.

        const uniqueResources = [
          ...new Map(combinedResources.map((item) => [item.id, item])).values(),
        ];

        setResources(uniqueResources);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Failed to load maintenance records");
        }
      } finally {
        if (!signal?.aborted && showLoading) {
          setLoading(false);
        }
      }
    },
    [token],
  );

  useEffect(() => {
    if (!token) {
      setError("Admin authentication token is unavailable.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    loadData(controller.signal);

    return () => controller.abort();
  }, [token, loadData]);

  // ================= SEARCH AND FILTER =================

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesStatus =
        statusFilter === "all" || record.status === statusFilter;

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        [
          record.resource_name,
          record.resource_type,
          record.location,
          record.reason,
          record.created_by_name,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(searchText));

      return matchesStatus && matchesSearch;
    });
  }, [records, statusFilter, search]);

  // ================= STATISTICS =================

  const statistics = useMemo(() => {
    return {
      total: records.length,

      scheduled: records.filter((item) => item.status === "scheduled").length,

      in_progress: records.filter((item) => item.status === "in_progress")
        .length,

      completed: records.filter((item) => item.status === "completed").length,
    };
  }, [records]);

  // ================= OPEN CREATE MODAL =================

  function openCreateModal() {
    setEditingRecord(null);

    setForm({
      ...EMPTY_FORM,
      resource_id: resources[0]?.id || "",
    });

    setError("");
    setSuccess("");

    setModalOpen(true);
  }

  // ================= OPEN EDIT MODAL =================

  function openEditModal(record) {
    setEditingRecord(record);

    setForm({
      resource_id: String(record.resource_id),
      reason: record.reason || "",
      starts_at: toDhakaInput(record.starts_at),
      ends_at: toDhakaInput(record.ends_at),
    });

    setError("");
    setSuccess("");

    setModalOpen(true);
  }

  // ================= FORM INPUT =================

  function handleInputChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // ================= SUBMIT FORM =================

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!editingRecord && !form.resource_id) {
      setError("Please select a resource.");
      return;
    }

    if (!form.reason.trim()) {
      setError("Maintenance reason is required.");
      return;
    }

    if (!form.starts_at || !form.ends_at) {
      setError("Please select both start and end times.");
      return;
    }

    if (form.starts_at >= form.ends_at) {
      setError("End time must be after start time.");
      return;
    }

    const maintenanceData = {
      reason: form.reason.trim(),
      starts_at: toDhakaTimestamp(form.starts_at),
      ends_at: toDhakaTimestamp(form.ends_at),
    };

    setSaving(true);

    try {
      if (editingRecord) {
        await updateAdminMaintenance(token, editingRecord.id, maintenanceData);

        setSuccess("Maintenance updated successfully.");
      } else {
        await createAdminMaintenance(token, {
          resource_id: form.resource_id,
          ...maintenanceData,
        });

        setSuccess("Maintenance scheduled successfully.");
      }

      setModalOpen(false);
      setEditingRecord(null);

      await loadData(undefined, false);
    } catch (err) {
      setError(err.message || "Unable to save maintenance record.");
    } finally {
      setSaving(false);
    }
  }

  // ================= UPDATE STATUS =================

  async function handleStatusChange(record, newStatus) {
    if (
      newStatus === "cancelled" &&
      !window.confirm("Are you sure you want to cancel this maintenance?")
    ) {
      return;
    }

    setError("");
    setSuccess("");

    setActionId(String(record.id));

    try {
      const updated = await updateAdminMaintenanceStatus(
        token,
        record.id,
        newStatus,
      );

      setRecords((previous) =>
        previous.map((item) =>
          String(item.id) === String(record.id) ? updated : item,
        ),
      );

      setSuccess(`Maintenance status changed to ${STATUS_LABELS[newStatus]}.`);
    } catch (err) {
      setError(err.message || "Unable to update maintenance status.");
    } finally {
      setActionId(null);
    }
  }

  // ================= REFRESH =================

  function handleRefresh() {
    setSuccess("");
    loadData(undefined, true);
  }

  // ================= RENDER =================

  return (
    <AdminLayout pageTitle="Maintenance Management">
      {/* ================= PAGE HEADER ================= */}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#142b2d]">
            Maintenance Management
          </h1>

          <p className="mt-2 text-sm text-[#647876]">
            Schedule, monitor and manage laboratory maintenance.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          disabled={resources.length === 0 || loading}
          className="flex items-center gap-2 rounded-lg bg-[#0b766e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#095f59] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon name="plus" size={18} />
          Schedule Maintenance
        </button>
      </div>

      {/* ================= NOTIFICATIONS ================= */}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {/* ================= STATISTICS ================= */}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total maintenance",
            value: statistics.total,
            icon: "wrench",
            color: "text-[#0b766e]",
          },
          {
            label: "Scheduled",
            value: statistics.scheduled,
            icon: "calendar",
            color: "text-blue-600",
          },
          {
            label: "In progress",
            value: statistics.in_progress,
            icon: "clock",
            color: "text-amber-600",
          },
          {
            label: "Completed",
            value: statistics.completed,
            icon: "check",
            color: "text-emerald-600",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[#dce5e2] bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#647876]">{item.label}</p>

              <span className={item.color}>
                <Icon name={item.icon} size={22} />
              </span>
            </div>

            <p className="mt-4 text-3xl font-bold text-[#142b2d]">
              {loading ? "—" : item.value}
            </p>
          </div>
        ))}
      </div>

      {/* ================= MAINTENANCE RECORDS ================= */}

      <section className="overflow-hidden rounded-xl border border-[#dce5e2] bg-white shadow-sm">
        {/* Section Header */}

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e5ece9] p-5">
          <div>
            <h2 className="text-lg font-semibold text-[#142b2d]">
              Maintenance Records
            </h2>

            <p className="mt-1 text-xs text-[#647876]">
              {filteredRecords.length} records found
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="rounded-lg border border-[#dce5e2] px-4 py-2 text-sm font-medium text-[#526e70] hover:bg-[#f4f7f6] disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {/* Search and Filter */}

        <div className="flex flex-col gap-3 border-b border-[#e5ece9] p-5 sm:flex-row">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#647876]">
              <Icon name="search" size={18} />
            </span>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search resource, reason or location..."
              className="h-11 w-full rounded-lg border border-[#dce5e2] pl-10 pr-4 text-sm outline-none focus:border-[#0b766e]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="h-11 rounded-lg border border-[#dce5e2] bg-white px-4 text-sm outline-none focus:border-[#0b766e]"
          >
            <option value="all">All statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* Table */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-[#f4f7f6] text-xs uppercase tracking-wide text-[#647876]">
              <tr>
                <th className="px-5 py-4">Resource</th>
                <th className="px-5 py-4">Maintenance reason</th>
                <th className="px-5 py-4">Schedule</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Created by</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#edf1ef]">
              {loading ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-16 text-center text-sm text-[#647876]"
                  >
                    Loading maintenance records...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-16 text-center text-sm text-[#647876]"
                  >
                    No maintenance records found.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => (
                  <tr key={record.id} className="transition hover:bg-[#f8faf9]">
                    {/* Resource */}

                    <td className="px-5 py-5">
                      <p className="font-semibold text-[#142b2d]">
                        {record.resource_name}
                      </p>

                      <p className="mt-1 text-xs text-[#647876]">
                        {record.resource_type}
                        {record.location ? ` · ${record.location}` : ""}
                      </p>
                    </td>

                    {/* Reason */}

                    <td className="max-w-[230px] px-5 py-5">
                      <p className="text-sm text-[#526e70]">{record.reason}</p>
                    </td>

                    {/* Schedule */}

                    <td className="px-5 py-5">
                      <p className="text-xs font-medium text-[#142b2d]">
                        Start: {formatDhakaDateTime(record.starts_at)}
                      </p>

                      <p className="mt-2 text-xs text-[#647876]">
                        End: {formatDhakaDateTime(record.ends_at)}
                      </p>
                    </td>

                    {/* Status */}

                    <td className="px-5 py-5">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusClass(record.status)}`}
                      >
                        {STATUS_LABELS[record.status] || record.status}
                      </span>
                    </td>

                    {/* Created by */}

                    <td className="px-5 py-5">
                      <p className="text-sm text-[#526e70]">
                        {record.created_by_name || "Administrator"}
                      </p>
                    </td>

                    {/* Actions */}

                    <td className="px-5 py-5">
                      <div className="flex flex-wrap items-center gap-2">
                        {record.status === "scheduled" && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(record)}
                              className="rounded-md border border-[#dce5e2] px-3 py-2 text-xs font-semibold text-[#526e70] hover:bg-[#f4f7f6]"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              disabled={actionId === String(record.id)}
                              onClick={() =>
                                handleStatusChange(record, "in_progress")
                              }
                              className="rounded-md bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                            >
                              Start
                            </button>
                          </>
                        )}

                        {record.status === "in_progress" && (
                          <button
                            type="button"
                            disabled={actionId === String(record.id)}
                            onClick={() =>
                              handleStatusChange(record, "completed")
                            }
                            className="rounded-md bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                          >
                            Complete
                          </button>
                        )}

                        {["scheduled", "in_progress"].includes(
                          record.status,
                        ) && (
                          <button
                            type="button"
                            disabled={actionId === String(record.id)}
                            onClick={() =>
                              handleStatusChange(record, "cancelled")
                            }
                            className="rounded-md bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}

                        {["completed", "cancelled"].includes(record.status) && (
                          <span className="text-xs text-[#9aa9a5]">
                            No actions
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ================= CREATE / EDIT MODAL ================= */}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            if (!saving) setModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="maintenance-modal-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            {/* Modal Header */}

            <div className="flex items-center justify-between border-b border-[#e5ece9] p-6">
              <div>
                <h2
                  id="maintenance-modal-title"
                  className="text-xl font-bold text-[#142b2d]"
                >
                  {editingRecord ? "Edit Maintenance" : "Schedule Maintenance"}
                </h2>

                <p className="mt-1 text-sm text-[#647876]">
                  Enter the maintenance details below.
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="text-2xl text-[#647876] hover:text-[#142b2d]"
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            {/* Modal Form */}

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {/* Resource */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#142b2d]">
                  Select Resource
                </label>

                <select
                  name="resource_id"
                  value={form.resource_id}
                  onChange={handleInputChange}
                  disabled={Boolean(editingRecord) || saving}
                  required={!editingRecord}
                  className="h-12 w-full rounded-lg border border-[#dce5e2] bg-white px-4 text-sm outline-none focus:border-[#0b766e] disabled:bg-[#f4f7f6]"
                >
                  <option value="">Choose a resource</option>

                  {resources.map((resource) => (
                    <option key={resource.id} value={resource.id}>
                      {resource.name}
                      {" · "}
                      {resource.resource_type}
                      {" · ID "}
                      {resource.id}
                    </option>
                  ))}

                  {editingRecord &&
                    !resources.some(
                      (item) => item.id === String(editingRecord.resource_id),
                    ) && (
                      <option value={form.resource_id}>
                        {editingRecord.resource_name}
                      </option>
                    )}
                </select>

                {editingRecord && (
                  <p className="mt-2 text-xs text-[#647876]">
                    The resource cannot be changed after scheduling.
                  </p>
                )}
              </div>

              {/* Reason */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#142b2d]">
                  Maintenance Reason
                </label>

                <textarea
                  name="reason"
                  value={form.reason}
                  onChange={handleInputChange}
                  rows="3"
                  maxLength="500"
                  required
                  placeholder="Describe why this resource needs maintenance..."
                  className="w-full rounded-lg border border-[#dce5e2] p-4 text-sm outline-none focus:border-[#0b766e]"
                />
              </div>

              {/* Date and Time */}

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#142b2d]">
                    Start Date & Time
                  </label>

                  <input
                    type="datetime-local"
                    name="starts_at"
                    value={form.starts_at}
                    onChange={handleInputChange}
                    step="60"
                    required
                    className="h-12 w-full rounded-lg border border-[#dce5e2] px-3 text-sm outline-none focus:border-[#0b766e]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#142b2d]">
                    End Date & Time
                  </label>

                  <input
                    type="datetime-local"
                    name="ends_at"
                    value={form.ends_at}
                    onChange={handleInputChange}
                    step="60"
                    required
                    className="h-12 w-full rounded-lg border border-[#dce5e2] px-3 text-sm outline-none focus:border-[#0b766e]"
                  />
                </div>
              </div>

              <p className="text-xs text-[#647876]">
                All selected times are interpreted as Dhaka time (UTC+06:00).
              </p>

              {/* Form Error */}

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              {/* Form Buttons */}

              <div className="flex flex-wrap justify-end gap-3 border-t border-[#e5ece9] pt-5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#dce5e2] px-5 py-3 text-sm font-semibold text-[#526e70] hover:bg-[#f4f7f6]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#0b766e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#095f59] disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingRecord
                      ? "Save Changes"
                      : "Schedule Maintenance"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
