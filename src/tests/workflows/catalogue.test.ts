import { describe, it, expect } from "vitest";
import { isClosingSoon, formatDeadline, slugify } from "@/lib/utils";

describe("catalogue utilities", () => {
  it("isClosingSoon returns true when deadline is within 7 days", () => {
    const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    expect(isClosingSoon(soon)).toBe(true);
  });

  it("isClosingSoon returns false when deadline is more than 7 days away", () => {
    const far = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    expect(isClosingSoon(far)).toBe(false);
  });

  it("isClosingSoon returns false for null deadline", () => {
    expect(isClosingSoon(null)).toBe(false);
  });

  it("isClosingSoon returns false for past deadline", () => {
    const past = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000);
    expect(isClosingSoon(past)).toBe(false);
  });

  it("formatDeadline returns a string with timezone label", () => {
    const date = new Date("2027-01-15T23:59:00Z");
    const result = formatDeadline(date, "Africa/Lagos");
    expect(result).toContain("Africa/Lagos");
  });

  it("formatDeadline returns fallback for null", () => {
    expect(formatDeadline(null, null)).toBe("No deadline specified");
  });

  it("slugify converts title to URL-safe string", () => {
    expect(slugify("Chevening Scholarship 2027")).toBe("chevening-scholarship-2027");
  });

  it("slugify handles special characters", () => {
    expect(slugify("Award & Fellowship (2027)")).toBe("award-fellowship-2027");
  });
});
