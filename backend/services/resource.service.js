const pool = require("../db");

// ================= GET RESOURCES =================

async function getResources(type) {
  let query = `
    SELECT
      id,
      name,
      resource_type,
      description,
      location,
      capacity,
      is_active,
      created_at
    FROM resources
    WHERE is_active = TRUE
  `;

  const values = [];

  if (type) {
    query += " AND resource_type = $1";
    values.push(type);
  }

  query += " ORDER BY name ASC";

  const result = await pool.query(query, values);

  return result.rows;
}

// ================= CHECK RESOURCE AVAILABILITY =================

async function getResourceAvailability(
  resourceId,
  startsAt,
  endsAt,
  db = pool,
  excludeBookingId = null,
) {
  const query = `
    SELECT
      r.id,
      r.name,
      r.resource_type,
      r.is_active,

      EXISTS (
        SELECT 1
        FROM booking_items b
        WHERE b.resource_id = r.id
          AND b.status IN (
            'pending',
            'approved',
            'checked_in'
          )
          AND b.starts_at < $3::timestamptz
          AND b.ends_at > $2::timestamptz
          AND ($4::bigint IS NULL OR b.booking_id <> $4::bigint)
      ) AS booking_conflict,

      EXISTS (
        SELECT 1
        FROM maintenance m
        WHERE m.resource_id = r.id
          AND m.status IN (
            'scheduled',
            'in_progress'
          )
          AND m.starts_at < $3::timestamptz
          AND m.ends_at > $2::timestamptz
      ) AS maintenance_conflict

    FROM resources r
    WHERE r.id = $1::bigint
  `;

  const result = await db.query(query, [
    resourceId,
    startsAt,
    endsAt,
    excludeBookingId,
  ]);

  if (result.rows.length === 0) {
    return null;
  }

  const resource = result.rows[0];

  let available = true;
  let reason = null;

  if (!resource.is_active) {
    available = false;
    reason = "inactive_resource";
  } else if (resource.maintenance_conflict) {
    available = false;
    reason = "maintenance_conflict";
  } else if (resource.booking_conflict) {
    available = false;
    reason = "booking_conflict";
  }

  return {
    resource_id: resource.id,
    resource_name: resource.name,
    resource_type: resource.resource_type,
    available,
    reason,
    starts_at: startsAt,
    ends_at: endsAt,
  };
}

// ================= EXPORT FUNCTIONS =================

module.exports = {
  getResources,
  getResourceAvailability,
};
