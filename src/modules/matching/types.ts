import type { ProfileSnapshot } from "@/modules/profiles/types";
import type { OpportunitySnapshot } from "@/modules/opportunities/types";

export interface MatchFactor {
  dimension: string;
  contribution: number;
  explanation: string;
}

export interface MatchResult {
  score: number; // 0-100
  factors: MatchFactor[];
}

export interface MatchInput {
  profile: ProfileSnapshot;
  opportunity: OpportunitySnapshot;
}
