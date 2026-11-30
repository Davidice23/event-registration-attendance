import { Prisma, RegistrationStatus, type PrismaClient } from "../generated/prisma/client.js";
import { EVENT_LOCK_TIMEOUT_MS, lockEventForUpdate } from "./lock.js";
import { eventSummarySelect, selectedToEventSummary, toEventSummary, type EventSummary } from "./summary.js";
import { isTransientDatabaseError } from "../registrations/service.js";

export type { EventSummary } from "./summary.js";

export interface CreateEventInput {
  title: string;
  description: string;
  startsAt: string;
  location: string;
  capacity: number;
  /** F-06: optional cutoff; null = no override (effective cutoff is startsAt). */
  registrationClosesAt: string | null;
}

export interface ValidationResult {
  value?: CreateEventInput;
  fields?: Record<string, string>;
}

const EXPECTED_KEYS = ["capacity", "description", "location", "startsAt", "title"];
const OPTIONAL_CREATE_KEYS = ["registrationClosesAt"];
const UPDATE_KEYS = ["capacity", "registrationClosesAt"];
const MIN_PUBLISH_LEAD_MS = 24 * 60 * 60 * 1000;
const MAX_CAPACITY = 2_147_483_647;
const DATE_TIME_MESSAGE = "Must be a valid ISO 8601 date-time with an explicit offset or Z.";
const DEADLINE_RANGE_MESSAGE = "Must be after the current server time and no later than startsAt.";
const CAPACITY_MESSAGE = "Must be an integer from 1 to 2147483647.";
const RFC3339_WITH_OFFSET = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;

function isValidOffsetDateTime(value: string): boolean {
  const match = RFC3339_WITH_OFFSET.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const [, year, month, day, hour, minute, second, offset] = match;
  const y = Number(year), m = Number(month), d = Number(day);
  const h = Number(hour), min = Number(minute), sec = Number(second);
  const leapYear = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const maxDay = daysInMonth[m - 1] ?? 0;
  if (m < 1 || m > 12 || d < 1 || d > maxDay || h > 23 || min > 59 || sec > 59) return false;
  if (offset !== "Z") {
    const offsetHour = Number(offset.slice(1, 3));
    const offsetMinute = Number(offset.slice(4, 6));
    if (offsetHour > 23 || offsetMinute > 59) return false;
  }
  return true;
}

function isValidCapacity(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= MAX_CAPACITY;
}

/**
 * Validates an optional registrationClosesAt and records any field error.
 * Returns the accepted value (string or null), or undefined when absent or invalid.
 * The range `now < deadline <= startsAt` is checked only when startsAt is known and the event has not
 * started; a started event is rejected afterwards with EVENT_STARTED (contract v1.0).
 */
function checkDeadline(value: unknown, now: Date, startsAt: Date | null, fields: Record<string, string>): string | null | undefined {
  if (value === undefined || value === null) return value;
  if (typeof value !== "string" || !isValidOffsetDateTime(value)) {
    fields.registrationClosesAt = DATE_TIME_MESSAGE;
    return undefined;
  }
  if (startsAt && now.getTime() < startsAt.getTime()) {
    const deadline = Date.parse(value);
    if (!(now.getTime() < deadline && deadline <= startsAt.getTime())) {
      fields.registrationClosesAt = DEADLINE_RANGE_MESSAGE;
      return undefined;
    }
  }
  return value;
}

export function validateCreateEvent(body: unknown, now: Date): ValidationResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { fields: { body: "Request body must be a JSON object." } };
  }

  const input = body as Record<string, unknown>;
  const fields: Record<string, string> = {};
  for (const key of Object.keys(input)) {
    if (!EXPECTED_KEYS.includes(key) && !OPTIONAL_CREATE_KEYS.includes(key)) fields[key] = "Unexpected field.";
  }
  for (const key of EXPECTED_KEYS) {
    if (!(key in input)) fields[key] = "Required field.";
  }

  const boundedText = (key: "title" | "description" | "location", max: number) => {
    const value = input[key];
    if (typeof value !== "string") {
      fields[key] = "Must be a string.";
      return "";
    }
    const trimmed = value.trim();
    if (trimmed.length < 1 || trimmed.length > max) fields[key] = `Must contain 1 to ${max} characters.`;
    return trimmed;
  };

  const title = boundedText("title", 120);
  const description = boundedText("description", 1000);
  const location = boundedText("location", 160);
  const startsAt = input.startsAt;
  const startsAtIsValid = typeof startsAt === "string" && isValidOffsetDateTime(startsAt);
  if (!startsAtIsValid) {
    fields.startsAt = DATE_TIME_MESSAGE;
  } else if (Date.parse(startsAt) - now.getTime() < MIN_PUBLISH_LEAD_MS) {
    fields.startsAt = "Must be at least 24 hours after the current server time.";
  }
  const capacity = input.capacity;
  if (!isValidCapacity(capacity)) fields.capacity = CAPACITY_MESSAGE;

  const registrationClosesAt = checkDeadline(input.registrationClosesAt, now, startsAtIsValid ? new Date(startsAt) : null, fields);

  if (Object.keys(fields).length > 0 || typeof startsAt !== "string" || typeof capacity !== "number") {
    return { fields };
  }
  return { value: { title, description, startsAt, location, capacity, registrationClosesAt: registrationClosesAt ?? null } };
}

export interface UpdateEventInput {
  capacity?: number;
  registrationClosesAt?: string | null;
}

export interface UpdateValidationResult {
  value?: UpdateEventInput;
  fields?: Record<string, string>;
}

/**
 * F-06 PATCH body. At least one of capacity / registrationClosesAt; an omitted key means unchanged and
 * `registrationClosesAt: null` clears the override. Every field error is collected in one result.
 */
export function validateUpdateEvent(body: unknown, context: { now: Date; startsAt: Date }): UpdateValidationResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { fields: { body: "Request body must be a JSON object." } };
  }
  const input = body as Record<string, unknown>;
  const fields: Record<string, string> = {};
  for (const key of Object.keys(input)) {
    if (!UPDATE_KEYS.includes(key)) fields[key] = "Unexpected field.";
  }
  if (!UPDATE_KEYS.some(key => key in input)) {
    fields.body = "At least one of capacity or registrationClosesAt is required.";
  }

  const value: UpdateEventInput = {};
  if ("capacity" in input) {
    if (isValidCapacity(input.capacity)) value.capacity = input.capacity;
    else fields.capacity = CAPACITY_MESSAGE;
  }
  if ("registrationClosesAt" in input) {
    const deadline = checkDeadline(input.registrationClosesAt, context.now, context.startsAt, fields);
    if (deadline !== undefined) value.registrationClosesAt = deadline;
  }

  return Object.keys(fields).length > 0 ? { fields } : { value };
}

export async function createPublishedEvent(prisma: PrismaClient, organizerId: string, input: CreateEventInput, now: Date): Promise<EventSummary> {
  const event = await prisma.event.create({
    data: {
      ...input,
      startsAt: new Date(input.startsAt),
      registrationClosesAt: input.registrationClosesAt === null ? null : new Date(input.registrationClosesAt),
      organizerId,
    },
    select: eventSummarySelect,
  });
  return selectedToEventSummary(event, now);
}

export async function listPublishedEvents(prisma: PrismaClient, now: Date): Promise<EventSummary[]> {
  const events = await prisma.event.findMany({
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    select: eventSummarySelect,
  });
  return events.map(event => selectedToEventSummary(event, now));
}

export async function listOrganizerEvents(prisma: PrismaClient, organizerId: string, now: Date): Promise<EventSummary[]> {
  const events = await prisma.event.findMany({
    where: { organizerId },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    select: eventSummarySelect,
  });
  return events.map(event => selectedToEventSummary(event, now));
}

export type EventUpdateErrorCode = "NOT_FOUND" | "VALIDATION_ERROR" | "EVENT_STARTED" | "CAPACITY_BELOW_ACTIVE" | "TEMPORARILY_UNAVAILABLE";

export class EventUpdateError extends Error {
  public readonly code: EventUpdateErrorCode;
  public readonly fields?: Record<string, string>;

  constructor(code: EventUpdateErrorCode, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "EventUpdateError";
    this.code = code;
    this.fields = fields;
  }
}

export const EVENT_UPDATE_ERROR_STATUS: Record<EventUpdateErrorCode, number> = {
  NOT_FOUND: 404,
  VALIDATION_ERROR: 400,
  EVENT_STARTED: 409,
  CAPACITY_BELOW_ACTIVE: 409,
  TEMPORARILY_UNAVAILABLE: 503,
};

export interface UpdateEventSettingsInput {
  eventId: string;
  organizerId: string;
  body: unknown;
}

/**
 * F-06 PATCH /api/events/:id (contract v1.0): owner-scoped lookup → shared Event lock → 404 before any
 * body check → 400 with every field error → 409 EVENT_STARTED → 409 CAPACITY_BELOW_ACTIVE → one update.
 * The clock is sampled once after the lock; nothing is written unless every rule passes.
 */
export async function updateEventSettings(
  prisma: PrismaClient,
  { eventId, organizerId, body }: UpdateEventSettingsInput,
  clock: () => Date = () => new Date(),
): Promise<EventSummary> {
  try {
    return await prisma.$transaction(
      async tx => {
        const owned = await tx.event.findFirst({ where: { id: eventId, organizerId }, select: { id: true } });
        if (!owned) throw new EventUpdateError("NOT_FOUND", "Event not found.");
        const event = await lockEventForUpdate(tx, eventId);
        if (!event) throw new EventUpdateError("NOT_FOUND", "Event not found.");

        const now = clock();
        const validation = validateUpdateEvent(body, { now, startsAt: event.startsAt });
        if (!validation.value) {
          throw new EventUpdateError("VALIDATION_ERROR", "Event details are invalid.", validation.fields ?? {});
        }
        if (now.getTime() >= event.startsAt.getTime()) {
          throw new EventUpdateError("EVENT_STARTED", "This event has already started.");
        }

        const update = validation.value;
        const activeCount = await tx.registration.count({ where: { eventId, status: RegistrationStatus.ACTIVE } });
        if (update.capacity !== undefined && update.capacity < activeCount) {
          throw new EventUpdateError("CAPACITY_BELOW_ACTIVE", "Capacity cannot be lower than the number of active registrations.");
        }

        const data: { capacity?: number; registrationClosesAt?: Date | null } = {};
        if (update.capacity !== undefined) data.capacity = update.capacity;
        if (update.registrationClosesAt !== undefined) {
          data.registrationClosesAt = update.registrationClosesAt === null ? null : new Date(update.registrationClosesAt);
        }
        const saved = await tx.event.update({
          where: { id: eventId },
          data,
          select: { id: true, title: true, description: true, startsAt: true, location: true, capacity: true, registrationClosesAt: true },
        });
        return toEventSummary(saved, activeCount, now);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: EVENT_LOCK_TIMEOUT_MS,
        timeout: EVENT_LOCK_TIMEOUT_MS * 2,
      },
    );
  } catch (error) {
    if (error instanceof EventUpdateError) throw error;
    if (isTransientDatabaseError(error)) {
      throw new EventUpdateError("TEMPORARILY_UNAVAILABLE", "Event settings are temporarily unavailable. Reload before retrying.");
    }
    throw error;
  }
}
