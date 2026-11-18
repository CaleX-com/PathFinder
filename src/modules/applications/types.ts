export type ApplicationStatus =
  | "not_started"
  | "in_progress"
  | "submitted"
  | "accepted"
  | "rejected"
  | "withdrawn";

export interface UpsertApplicationInput {
  opportunityId: string;
  status: ApplicationStatus;
  notes?: string;
  appliedAt?: string; // ISO date string
}
