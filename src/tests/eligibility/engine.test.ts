import { describe, it, expect } from "vitest";
import { evaluateEligibility } from "@/modules/eligibility/engine";
import type { ProfileSnapshot } from "@/modules/profiles/types";
import type { EligibilityCriterionInput } from "@/modules/eligibility/types";

const baseProfile: ProfileSnapshot = {
  userId: "test-user",
  userType: "undergraduate",
  nationality: "NG",
  countryOfResidence: "NG",
  educationStatus: "in_progress",
  institutionName: "University of Lagos",
  courseField: "Computer Science",
  academicLevel: "BSc",
  graduationYear: 2026,
  nyscStatus: "not_applicable",
  careerGoals: "Software engineering",
  skills: ["JavaScript", "Python"],
};

function criterion(
  overrides: Partial<EligibilityCriterionInput>
): EligibilityCriterionInput {
  return {
    id: "crit-1",
    criterionType: "nationality",
    operator: "in",
    requiredValue: ["NG", "GH"],
    displayText: "Open to Nigerian and Ghanaian applicants",
    isMandatory: true,
    needsReview: false,
    ...overrides,
  };
}

describe("evaluateEligibility", () => {
  it("returns eligible when no criteria", () => {
    const result = evaluateEligibility({ profile: baseProfile, criteria: [] });
    expect(result.overallOutcome).toBe("eligible");
  });

  it("returns eligible when all mandatory criteria are met", () => {
    const result = evaluateEligibility({
      profile: baseProfile,
      criteria: [criterion({})],
    });
    expect(result.overallOutcome).toBe("eligible");
    expect(result.criterionResults[0].result).toBe("met");
  });

  it("returns not_eligible when a mandatory criterion is not_met", () => {
    const result = evaluateEligibility({
      profile: baseProfile,
      criteria: [
        criterion({
          operator: "in",
          requiredValue: ["US", "UK"],
          displayText: "Open to US and UK applicants only",
        }),
      ],
    });
    expect(result.overallOutcome).toBe("not_eligible");
    expect(result.criterionResults[0].result).toBe("not_met");
  });

  it("returns likely_eligible when mandatory profile field is null", () => {
    const profileMissingNationality = { ...baseProfile, nationality: null };
    const result = evaluateEligibility({
      profile: profileMissingNationality,
      criteria: [criterion({})],
    });
    expect(result.overallOutcome).toBe("likely_eligible");
    expect(result.criterionResults[0].result).toBe("unknown");
  });

  it("returns needs_review when criterion has needsReview flag", () => {
    const result = evaluateEligibility({
      profile: baseProfile,
      criteria: [criterion({ needsReview: true })],
    });
    expect(result.overallOutcome).toBe("needs_review");
    expect(result.criterionResults[0].result).toBe("needs_review");
  });

  it("not_eligible takes priority over unknown", () => {
    const profileMissingNationality = { ...baseProfile, nationality: null };
    const result = evaluateEligibility({
      profile: profileMissingNationality,
      criteria: [
        criterion({ id: "crit-1" }),
        criterion({
          id: "crit-2",
          criterionType: "education_level",
          operator: "eq",
          requiredValue: "PhD",
          displayText: "PhD required",
        }),
      ],
    });
    expect(result.overallOutcome).toBe("not_eligible");
  });

  it("preferred (non-mandatory) failure does not cause not_eligible", () => {
    const result = evaluateEligibility({
      profile: baseProfile,
      criteria: [
        criterion({
          isMandatory: false,
          operator: "in",
          requiredValue: ["US"],
          displayText: "Preferred: US applicants",
        }),
      ],
    });
    expect(result.overallOutcome).toBe("eligible");
  });

  it("evaluates gte operator correctly", () => {
    const result = evaluateEligibility({
      profile: { ...baseProfile, graduationYear: 2026 },
      criteria: [
        criterion({
          criterionType: "graduation_year",
          operator: "gte",
          requiredValue: 2024,
          displayText: "Must graduate 2024 or later",
        }),
      ],
    });
    expect(result.overallOutcome).toBe("eligible");
    expect(result.criterionResults[0].result).toBe("met");
  });

  it("evaluates lte operator correctly", () => {
    const result = evaluateEligibility({
      profile: { ...baseProfile, graduationYear: 2030 },
      criteria: [
        criterion({
          criterionType: "graduation_year",
          operator: "lte",
          requiredValue: 2025,
          displayText: "Must graduate by 2025",
        }),
      ],
    });
    expect(result.overallOutcome).toBe("not_eligible");
    expect(result.criterionResults[0].result).toBe("not_met");
  });
});
