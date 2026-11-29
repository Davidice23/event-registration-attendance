-- F-05 registration cancellation/history and registration cutoff foundation.
-- This change is intentionally roll-forward-only once CANCELLED rows exist.
BEGIN;

CREATE TYPE "RegistrationStatus" AS ENUM ('ACTIVE', 'CANCELLED');

ALTER TABLE "events"
  ADD COLUMN "registrationClosesAt" TIMESTAMPTZ(6);

ALTER TABLE "registrations"
  ADD COLUMN "status" "RegistrationStatus" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "cancelledAt" TIMESTAMPTZ(6),
  ADD CONSTRAINT "registrations_status_cancelledAt_check"
    CHECK (
      ("status" = 'ACTIVE' AND "cancelledAt" IS NULL)
      OR ("status" = 'CANCELLED' AND "cancelledAt" IS NOT NULL)
    );

-- Create the replacement while the previous unique index still protects existing rows.
CREATE UNIQUE INDEX "registrations_active_eventId_participantId_key"
  ON "registrations"("eventId", "participantId")
  WHERE "status" = 'ACTIVE';

DROP INDEX "registrations_eventId_participantId_key";

COMMIT;
