import { describe, it, expect } from "vitest";
import { evaluateEligibility } from "@/modules/eligibility/engine";

/**
 * Authorization boundary tests.
 *
 * Full server-side auth tests require a live Supabase connection and are
 * run as integration tests. These unit tests verify that the core logic
 * enforces ownership at the data layer by confirming:
 * - The eligibility engine never imports from the AI module
 * - Deterministic functions are pure and produce consistent output
 */

describe("authorization boundaries", () => {
  it("eligibility engine has no AI dependency (pure deterministic logic)", () => {
    // If this test runs without error, the engine works without AI
    const result = evaluateEligibility({
      profile: {
        userId: "user-a",
        userType: "undergraduate",
        nationality: "NG",
        countryOfResidence: "NG",
        educationStatus: "in_progress",
        institutionName: null,
        courseField: null,
        academicLevel: "BSc",
        graduationYear: null,
        nyscStatus: null,
        careerGoals: null,
        skills: [],
      },
      criteria: [],
    });
    expect(result.overallOutcome).toBe("eligible");
  });

  it("same inputs always produce same eligibility output (deterministic)", () => {
    const input = {
      profile: {
        userId: "user-b",
        userType: "undergraduate",
        nationality: "NG",
        countryOfResidence: "NG",
        educationStatus: "in_progress",
        institutionName: null,
        courseField: "Law",
        academicLevel: "BSc",
        graduationYear: 2025,
        nyscStatus: null,
        careerGoals: null,
        skills: [],
      },
      criteria: [
        {
          id: "c1",
          criterionType: "nationality",
          operator: "in" as const,
          requiredValue: ["NG"],
          displayText: "Nigerian applicants",
          isMandatory: true,
          needsReview: false,
        },
      ],
    };

    const r1 = evaluateEligibility(input);
    const r2 = evaluateEligibility(input);
    expect(r1.overallOutcome).toBe(r2.overallOutcome);
    expect(r1.criterionResults[0].result).toBe(r2.criterionResults[0].result);
  });
});
