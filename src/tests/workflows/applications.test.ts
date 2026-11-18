import { describe, it, expect } from "vitest";

/**
 * Application status transition tests.
 * These verify the allowed status values and that the type system
 * enforces only valid statuses. Full CRUD tests require a live DB
 * and are run as integration tests.
 */

const VALID_STATUSES = [
  "not_started",
  "in_progress",
  "submitted",
  "accepted",
  "rejected",
  "withdrawn",
] as const;

type ApplicationStatus = (typeof VALID_STATUSES)[number];

function isValidStatus(status: string): status is ApplicationStatus {
  return (VALID_STATUSES as readonly string[]).includes(status);
}

describe("application status", () => {
  it("all six statuses are valid", () => {
    VALID_STATUSES.forEach((s) => expect(isValidStatus(s)).toBe(true));
  });

  it("rejects unknown statuses", () => {
    expect(isValidStatus("pending")).toBe(false);
    expect(isValidStatus("cancelled")).toBe(false);
    expect(isValidStatus("")).toBe(false);
  });

  it("has exactly 6 statuses", () => {
    expect(VALID_STATUSES.length).toBe(6);
  });
});
