BEGIN;

ALTER TABLE resources
ADD COLUMN schedule_version BIGINT NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION prevent_schedule_conflicts()
RETURNS TRIGGER
LANGUAGE plpgsql
VOLATILE
AS $$
BEGIN
    IF TG_TABLE_NAME = 'booking_items' THEN

        IF NEW.status NOT IN (
            'pending', 'approved', 'checked_in'
        ) THEN
            RETURN NEW;
        END IF;

        UPDATE public.resources
        SET schedule_version = schedule_version + 1
        WHERE id = NEW.resource_id;

        IF EXISTS (
            SELECT 1
            FROM public.maintenance m
            WHERE m.resource_id = NEW.resource_id
            AND m.status IN ('scheduled', 'in_progress')
            AND m.starts_at < NEW.ends_at
            AND m.ends_at > NEW.starts_at
        ) THEN
            RAISE EXCEPTION
                'Resource unavailable due to maintenance'
                USING ERRCODE = '23P01';
        END IF;

    ELSIF TG_TABLE_NAME = 'maintenance' THEN

        IF NEW.status NOT IN (
            'scheduled', 'in_progress'
        ) THEN
            RETURN NEW;
        END IF;

        UPDATE public.resources
        SET schedule_version = schedule_version + 1
        WHERE id = NEW.resource_id;

        IF EXISTS (
            SELECT 1
            FROM public.booking_items b
            WHERE b.resource_id = NEW.resource_id
            AND b.status IN (
                'pending', 'approved', 'checked_in'
            )
            AND b.starts_at < NEW.ends_at
            AND b.ends_at > NEW.starts_at
        ) THEN
            RAISE EXCEPTION
                'Maintenance conflicts with an existing booking'
                USING ERRCODE = '23P01';
        END IF;

    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER check_booking_maintenance
BEFORE INSERT OR UPDATE ON booking_items
FOR EACH ROW
EXECUTE FUNCTION prevent_schedule_conflicts();

CREATE TRIGGER check_maintenance_booking
BEFORE INSERT OR UPDATE ON maintenance
FOR EACH ROW
EXECUTE FUNCTION prevent_schedule_conflicts();

COMMIT;