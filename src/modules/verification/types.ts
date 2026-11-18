export interface CreateOpportunityInput {
  title: string;
  slug: string;
  description?: string;
  categoryId: string;
  organizationId?: string;
  deliveryMode?: "remote" | "in_person" | "hybrid";
  officialUrl?: string;
  applicationUrl?: string;
  deadline?: Date;
  deadlineTimezone?: string;
  deadlineIsRolling?: boolean;
  isSiwesRelevant?: boolean;
}

export interface LifecycleStatus {
  status:
    | "draft"
    | "under_review"
    | "published_open"
    | "upcoming"
    | "closing_soon"
    | "closed_expired"
    | "needs_recheck"
    | "archived";
}
