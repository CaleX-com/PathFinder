// Pure deterministic eligibility engine — zero AI imports
import type {
  EligibilityInput,
  EligibilityAssessmentResult,
  CriterionEvaluation,
  CriterionResult,
} from "./types";
import type { ProfileSnapshot } from "@/modules/profiles/types";

function getProfileValue(
  profile: ProfileSnapshot,
  criterionType: string
): unknown {
  switch (criterionType) {
    case "nationality":
      return profile.nationality;
    case "residence":
      return profile.countryOfResidence;
    case "education_level":
      return profile.academicLevel;
    case "graduation_year":
      return profile.graduationYear;
    case "nysc_status":
      return profile.nyscStatus;
    case "user_type":
      return profile.userType;
    default:
      return null;
  }
}

function evaluateSingleCriterion(
  criterionId: string,
  criterionType: string,
  operator: string | null,
  requiredValue: unknown,
  displayText: string,
  isMandatory: boolean,
  needsReview: boolean,
  profile: ProfileSnapshot
): CriterionEvaluation {
  // Unstructured criteria — always needs_review
  if (needsReview || !operator || requiredValue === null || requiredValue === undefined) {
    return {
      criterionId,
      result: "needs_review",
      reason: `"${displayText}" requires manual review — criterion cannot be automatically evaluated.`,
    };
  }

  const profileValue = getProfileValue(profile, criterionType);

  // Missing profile data — unknown, never a pass
  if (profileValue === null || profileValue === undefined) {
    return {
      criterionId,
      result: "unknown",
      reason: `Your profile does not include ${criterionType.replace(/_/g, " ")}. Add it to get a full eligibility check.`,
    };
  }

  // Evaluate based on operator
  let met = false;

  switch (operator) {
    case "eq":
      met = String(profileValue).toLowerCase() === String(requiredValue).toLowerCase();
      break;
    case "not_eq":
      met = String(profileValue).toLowerCase() !== String(requiredValue).toLowerCase();
      break;
    case "gte":
      met = Number(profileValue) >= Number(requiredValue);
      break;
    case "lte":
      met = Number(profileValue) <= Number(requiredValue);
      break;
    case "in": {
      const list = Array.isArray(requiredValue) ? requiredValue : [requiredValue];
      met = list.map((v: unknown) => String(v).toLowerCase()).includes(
        String(profileValue).toLowerCase()
      );
      break;
    }
    case "not_in": {
      const list = Array.isArray(requiredValue) ? requiredValue : [requiredValue];
      met = !list.map((v: unknown) => String(v).toLowerCase()).includes(
        String(profileValue).toLowerCase()
      );
      break;
    }
    default:
      return {
        criterionId,
        result: "needs_review",
        reason: `Unknown operator "${operator}" — this criterion requires manual review.`,
      };
  }

  if (met) {
    return {
      criterionId,
      result: "met",
      reason: `${displayText} — your profile meets this requirement.`,
    };
  }

  return {
    criterionId,
    result: "not_met",
    reason: `${displayText} — your profile does not meet this requirement.`,
  };
}

export function evaluateEligibility(
  input: EligibilityInput
): EligibilityAssessmentResult {
  const { profile, criteria } = input;

  if (criteria.length === 0) {
    return {
      overallOutcome: "eligible",
      criterionResults: [],
      computedAt: new Date(),
    };
  }

  const criterionResults: CriterionEvaluation[] = criteria.map((c) =>
    evaluateSingleCriterion(
      c.id,
      c.criterionType,
      c.operator,
      c.requiredValue,
      c.displayText,
      c.isMandatory,
      c.needsReview,
      profile
    )
  );

  // Determine overall outcome
  const mandatoryResults = criterionResults.filter((_, i) => criteria[i].isMandatory);

  const hasNotMet = mandatoryResults.some((r) => r.result === "not_met");
  if (hasNotMet) {
    return { overallOutcome: "not_eligible", criterionResults, computedAt: new Date() };
  }

  const hasNeedsReview = mandatoryResults.some((r) => r.result === "needs_review");
  if (hasNeedsReview) {
    return { overallOutcome: "needs_review", criterionResults, computedAt: new Date() };
  }

  const hasUnknown = mandatoryResults.some((r) => r.result === "unknown");
  if (hasUnknown) {
    return { overallOutcome: "likely_eligible", criterionResults, computedAt: new Date() };
  }

  return { overallOutcome: "eligible", criterionResults, computedAt: new Date() };
}
