"use server";

import { transitionStatusAction } from "@/modules/opportunities/actions";

export async function publishOpportunityAction(
  opportunityId: string,
  notes?: string
) {
  return transitionStatusAction(opportunityId, "published_open", notes);
}

export async function closeOpportunityAction(
  opportunityId: string,
  notes?: string
) {
  return transitionStatusAction(opportunityId, "closed_expired", notes);
}

export async function archiveOpportunityAction(
  opportunityId: string,
  notes?: string
) {
  return transitionStatusAction(opportunityId, "archived", notes);
}

export async function flagForRecheckAction(
  opportunityId: string,
  notes?: string
) {
  return transitionStatusAction(opportunityId, "needs_recheck", notes);
}
