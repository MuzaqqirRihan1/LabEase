const pool = require("../db");

// ================= MAINTENANCE ERROR =================

class MaintenanceError extends Error {
  constructor(status, message, reason = null) {
    super(message);
    this.status = status;
    this.reason = reason;
  }
}

const maintenanceStatuses = [
  "scheduled",
  "in_progress",
  "completed",
  "cancelled",
];

// ================= VALIDATE INPUT =================

function validateMaintenanceInput({ reason, startsAt, endsAt }) {
  if (!reason || typeof reason !== "string" || !reason.trim()) {
    throw new MaintenanceError(
      400,
      "Maintenance reason is required",
      "invalid_reason",
    );
  }

  const start = new Date(startsAt);
  const end = new Date(endsAt);

  if (
    !startsAt ||
    !endsAt ||
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    throw new MaintenanceError(
      400,
      "Valid maintenance start and end times are required",
      "invalid_datetime",
    );
  }

  if (end <= start) {
    throw new MaintenanceError(
      400,
      "Maintenance end time must be after start time",
      "invalid_maintenance_duration",
    );
  }
}

function validateId(id) {
  if (!/^[1-9]\d*$/.test(String(id ?? ""))) {
    throw new MaintenanceError(
      400,
      "Invalid maintenance or resource ID",
      "invalid_id",
    );
  }
}

// ================= HANDLE DATABASE ERRORS =================

function handleMaintenanceError(error) {
  if (error.code === "23P01") {
    throw new MaintenanceError(
      409,
      error.message.includes("Maintenance conflicts")
        ? "Maintenance conflicts with an existing booking"
        : "The resource already has overlapping maintenance",
      "maintenance_conflict",
    );
  }

  if (error.code === "23503") {
    throw new MaintenanceError(
      404,
      "Resource or administrator not found",
      "reference_not_found",
    );
  }

  throw error;
}

// ================= LIST MAINTENANCE =================

async function getAllMaintenance({ status, resourceId, search } = {}) {
  const conditions = [];
  const values = [];

  if (status) {
    if (!maintenanceStatuses.includes(status)) {
      throw new MaintenanceError(
        400,
        "Invalid maintenance status",
        "invalid_status",
      );
    }

    values.push(status);
    conditions.push(`m.status = $${values.length}`);
  }

  if (resourceId) {
    validateId(resourceId);

    values.push(resourceId);
    conditions.push(`m.resource_id = $${values.length}::bigint`);
  }

  if (search && search.trim()) {
    values.push(`%${search.trim()}%`);

    conditions.push(`
      (
        r.name ILIKE $${values.length}
        OR m.reason ILIKE $${values.length}
        OR r.location ILIKE $${values.length}
      )
    `);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";

  const result = await pool.query(
    `
      SELECT
        m.id,
        m.resource_id,
        r.name AS resource_name,
        r.resource_type,
        r.location,
        m.reason,
        m.starts_at,
        m.ends_at,
        m.status,
        m.created_by,
        u.full_name AS created_by_name,
        m.created_at

      FROM maintenance m

      JOIN resources r
        ON r.id = m.resource_id

      LEFT JOIN users u
        ON u.id = m.created_by

      ${whereClause}

      ORDER BY m.starts_at DESC, m.id DESC
    `,
    values,
  );

  return result.rows;
}

// ================= GET MAINTENANCE BY ID =================

async function getMaintenanceById(id) {
  validateId(id);

  const result = await pool.query(
    `
      SELECT
        m.id,
        m.resource_id,
        r.name AS resource_name,
        r.resource_type,
        r.location,
        m.reason,
        m.starts_at,
        m.ends_at,
        m.status,
        m.created_by,
        u.full_name AS created_by_name,
        m.created_at

      FROM maintenance m

      JOIN resources r
        ON r.id = m.resource_id

      LEFT JOIN users u
        ON u.id = m.created_by

      WHERE m.id = $1::bigint
    `,
    [id],
  );

  return result.rows[0] || null;
}

// ================= CREATE MAINTENANCE =================

async function createMaintenance({
  resourceId,
  reason,
  startsAt,
  endsAt,
  createdBy,
}) {
  validateId(resourceId);
  validateId(createdBy);

  validateMaintenanceInput({
    reason,
    startsAt,
    endsAt,
  });

  try {
    // Check whether the resource exists

    const resource = await pool.query(
      `
        SELECT id
        FROM resources
        WHERE id = $1::bigint
      `,
      [resourceId],
    );

    if (resource.rows.length === 0) {
      throw new MaintenanceError(
        404,
        "Resource not found",
        "resource_not_found",
      );
    }

    // Create maintenance record

    const result = await pool.query(
      `
        INSERT INTO maintenance (
          resource_id,
          reason,
          starts_at,
          ends_at,
          status,
          created_by
        )
        VALUES (
          $1,
          $2,
          $3::timestamptz,
          $4::timestamptz,
          'scheduled',
          $5
        )
        RETURNING id
      `,
      [resourceId, reason.trim(), startsAt, endsAt, createdBy],
    );

    return await getMaintenanceById(result.rows[0].id);
  } catch (error) {
    if (error instanceof MaintenanceError) {
      throw error;
    }

    handleMaintenanceError(error);
  }
}

// ================= UPDATE MAINTENANCE DETAILS =================

async function updateMaintenanceDetails(id, { reason, startsAt, endsAt }) {
  validateId(id);

  validateMaintenanceInput({
    reason,
    startsAt,
    endsAt,
  });

  const existing = await getMaintenanceById(id);

  if (!existing) {
    throw new MaintenanceError(
      404,
      "Maintenance record not found",
      "maintenance_not_found",
    );
  }

  if (existing.status !== "scheduled") {
    throw new MaintenanceError(
      409,
      "Only scheduled maintenance can be edited",
      "invalid_maintenance_status",
    );
  }

  try {
    const result = await pool.query(
      `
        UPDATE maintenance
        SET
          reason = $2,
          starts_at = $3::timestamptz,
          ends_at = $4::timestamptz

        WHERE id = $1::bigint
          AND status = 'scheduled'

        RETURNING id
      `,
      [id, reason.trim(), startsAt, endsAt],
    );

    if (result.rows.length === 0) {
      throw new MaintenanceError(
        409,
        "Maintenance status changed and cannot be edited",
        "maintenance_update_conflict",
      );
    }

    return await getMaintenanceById(id);
  } catch (error) {
    if (error instanceof MaintenanceError) {
      throw error;
    }

    handleMaintenanceError(error);
  }
}

// ================= UPDATE MAINTENANCE STATUS =================

async function updateMaintenanceStatus(id, newStatus) {
  validateId(id);

  if (!maintenanceStatuses.includes(newStatus)) {
    throw new MaintenanceError(
      400,
      "Invalid maintenance status",
      "invalid_status",
    );
  }

  const existing = await getMaintenanceById(id);

  if (!existing) {
    throw new MaintenanceError(
      404,
      "Maintenance record not found",
      "maintenance_not_found",
    );
  }

  // Allowed status transitions

  const allowedTransitions = {
    scheduled: ["in_progress", "cancelled"],
    in_progress: ["completed", "cancelled"],
    completed: [],
    cancelled: [],
  };

  if (!allowedTransitions[existing.status].includes(newStatus)) {
    throw new MaintenanceError(
      409,
      `Cannot change maintenance status from ${existing.status} to ${newStatus}`,
      "invalid_status_transition",
    );
  }

  try {
    const result = await pool.query(
      `
        UPDATE maintenance
        SET status = $2

        WHERE id = $1::bigint
          AND status = $3

        RETURNING id
      `,
      [id, newStatus, existing.status],
    );

    if (result.rows.length === 0) {
      throw new MaintenanceError(
        409,
        "Maintenance status changed. Please refresh and try again",
        "maintenance_update_conflict",
      );
    }

    return await getMaintenanceById(id);
  } catch (error) {
    if (error instanceof MaintenanceError) {
      throw error;
    }

    handleMaintenanceError(error);
  }
}

// ================= EXPORT FUNCTIONS =================

module.exports = {
  getAllMaintenance,
  getMaintenanceById,
  createMaintenance,
  updateMaintenanceDetails,
  updateMaintenanceStatus,
  MaintenanceError,
};
