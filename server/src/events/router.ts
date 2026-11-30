import { Router, type NextFunction, type Request, type Response } from "express";
import type { PrismaClient } from "../generated/prisma/client.js";
import { Role } from "../generated/prisma/client.js";
import { requireAuth, requireRole } from "../auth/middleware.js";
import {
  createPublishedEvent,
  EVENT_UPDATE_ERROR_STATUS,
  EventUpdateError,
  listOrganizerEvents,
  listPublishedEvents,
  updateEventSettings,
  validateCreateEvent,
} from "./service.js";
import { listOrganizerRoster } from "./roster.js";
import { CHECK_IN_ERROR_STATUS, CheckInError, checkInRegistration } from "./check-in.js";
import { getAttendanceSummary } from "./attendance-summary.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createEventsRouter(prisma: PrismaClient, clock: () => Date = () => new Date()): Router {
  const router = Router();
  const noStore = (_req: Request, res: Response, next: NextFunction) => {
    res.set("Cache-Control", "no-store");
    next();
  };

  router.post("/events", noStore, requireAuth, requireRole([Role.ORGANIZER]), async (req: Request, res: Response) => {
    const now = clock();
    const validation = validateCreateEvent(req.body, now);
    if (!validation.value) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Event details are invalid.", fields: validation.fields ?? {} } });
    }
    try {
      const event = await createPublishedEvent(prisma, req.currentUser!.id, validation.value, now);
      return res.status(201).json({ data: event });
    } catch {
      return res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unable to publish event." } });
    }
  });

  router.get("/events", noStore, requireAuth, requireRole([Role.PARTICIPANT]), async (_req: Request, res: Response) => {
    try {
      const events = await listPublishedEvents(prisma, clock());
      return res.status(200).json({ data: events });
    } catch {
      return res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unable to load events." } });
    }
  });

  router.get("/organizer/events", noStore, requireAuth, requireRole([Role.ORGANIZER]), async (req: Request, res: Response) => {
    try {
      const events = await listOrganizerEvents(prisma, req.currentUser!.id, clock());
      return res.status(200).json({ data: events });
    } catch {
      return res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unable to load events." } });
    }
  });

  // F-06: owner-only deadline/capacity update. Auth and role run before the UUID check; the service
  // answers 404 for a missing or foreign Event before looking at the body (no existence leak).
  router.patch("/events/:eventId", noStore, requireAuth, requireRole([Role.ORGANIZER]), async (req: Request, res: Response) => {
    const eventId = String(req.params.eventId);
    if (!UUID.test(eventId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Event ID must be a UUID." } });
    }
    try {
      const event = await updateEventSettings(prisma, { eventId, organizerId: req.currentUser!.id, body: req.body }, clock);
      return res.status(200).json({ data: event });
    } catch (error) {
      if (error instanceof EventUpdateError) {
        const body = error.fields
          ? { error: { code: error.code, message: error.message, fields: error.fields } }
          : { error: { code: error.code, message: error.message } };
        return res.status(EVENT_UPDATE_ERROR_STATUS[error.code]).json(body);
      }
      return res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unable to update event." } });
    }
  });

  // F-07 check-in (contract v1.0): auth/role before UUID checks; the service answers one 404 before the body.
  router.post("/organizer/events/:eventId/registrations/:registrationId/check-in", noStore, requireAuth, requireRole([Role.ORGANIZER]), async (req: Request, res: Response) => {
    const eventId = String(req.params.eventId);
    const registrationId = String(req.params.registrationId);
    if (!UUID.test(eventId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Event ID must be a UUID." } });
    }
    if (!UUID.test(registrationId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Registration ID must be a UUID." } });
    }
    try {
      const result = await checkInRegistration(prisma, { eventId, registrationId, organizerId: req.currentUser!.id, body: req.body }, clock);
      return res.status(200).json({ data: result });
    } catch (error) {
      if (error instanceof CheckInError) {
        return res.status(CHECK_IN_ERROR_STATUS[error.code]).json({ error: { code: error.code, message: error.message } });
      }
      return res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unable to check in." } });
    }
  });

  // F-08: perform the same auth, UUID and query checks as the owner-scoped roster.
  router.get("/organizer/events/:eventId/attendance-summary", noStore, requireAuth, requireRole([Role.ORGANIZER]), async (req: Request, res: Response) => {
    const eventId = String(req.params.eventId);
    if (!UUID.test(eventId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Event ID must be a UUID." } });
    }
    if (Object.keys(req.query).length > 0) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Query parameters are not accepted." } });
    }
    try {
      const summary = await getAttendanceSummary(prisma, eventId, req.currentUser!.id);
      if (summary === null) {
        return res.status(404).json({ error: { code: "NOT_FOUND", message: "Event not found." } });
      }
      return res.status(200).json({ data: summary });
    } catch {
      return res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unable to load attendance summary." } });
    }
  });

  router.get("/organizer/events/:eventId/registrations", noStore, requireAuth, requireRole([Role.ORGANIZER]), async (req: Request, res: Response) => {
    const eventId = String(req.params.eventId);
    if (!UUID.test(eventId)) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Event ID must be a UUID." } });
    }
    if (Object.keys(req.query).length > 0) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Query parameters are not accepted." } });
    }

    try {
      const roster = await listOrganizerRoster(prisma, eventId, req.currentUser!.id);
      if (roster === null) {
        return res.status(404).json({ error: { code: "NOT_FOUND", message: "Event not found." } });
      }
      return res.status(200).json({ data: roster });
    } catch {
      return res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Unable to load event registrations." } });
    }
  });

  return router;
}
