import type { ProfileSnapshot } from "@/modules/profiles/types";

export type CriterionResult = "met" | "not_met" | "unknown" | "needs_review";
export type EligibilityOutcome =
  | "eligible"
  | "likely_eligible"
  | "needs_review"
  | "not_eligible";

export interface CriterionEvaluation {
  criterionId: string;
  result: CriterionResult;
  reason: string;
}

export interface EligibilityAssessmentResult {
  overallOutcome: EligibilityOutcome;
  criterionResults: CriterionEvaluation[];
  computedAt: Date;
}

export interface EligibilityCriterionInput {
  id: string;
  criterionType: string;
  operator: string | null;
  requiredValue: unknown;
  displayText: string;
  isMandatory: boolean;
  needsReview: boolean;
}

export interface EligibilityInput {
  profile: ProfileSnapshot;
  criteria: EligibilityCriterionInput[];
}
