-- F-07 check-in (Sprint 3 contract v1.0). Roll-forward only: never drop checkedInAt once rows are checked in.
BEGIN;

ALTER TABLE "registrations"
  ADD COLUMN "checkedInAt" TIMESTAMPTZ(6),
  ADD CONSTRAINT "registrations_checkedInAt_active_check"
    CHECK ("checkedInAt" IS NULL OR "status" = 'ACTIVE');

COMMIT;
