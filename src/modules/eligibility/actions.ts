"use server";

import { db } from "@/db";
import { eligibilityCriteria, eligibilityAssessments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { getProfileSnapshot } from "@/modules/profiles/queries";
import { evaluateEligibility } from "./engine";

export async function computeAndSaveAssessment(opportunityId: string) {
  const session = await requireSession();
  const userId = session.user.id;

  const profile = await getProfileSnapshot(userId);
  if (!profile) {
    return { error: "Please complete your profile before checking eligibility." };
  }

  const criteria = await db.query.eligibilityCriteria.findMany({
    where: eq(eligibilityCriteria.opportunityId, opportunityId),
  });

  const result = evaluateEligibility({
    profile,
    criteria: criteria.map((c) => ({
      id: c.id,
      criterionType: c.criterionType,
      operator: c.operator,
      requiredValue: c.requiredValue,
      displayText: c.displayText,
      isMandatory: c.isMandatory,
      needsReview: c.needsReview,
    })),
  });

  const [saved] = await db
    .insert(eligibilityAssessments)
    .values({
      userId,
      opportunityId,
      overallOutcome: result.overallOutcome,
      criterionResults: result.criterionResults,
      profileSnapshot: profile,
      computedAt: result.computedAt,
    })
    .returning();

  return { success: true, assessment: saved, result };
}

export async function getLatestAssessment(userId: string, opportunityId: string) {
  const rows = await db.query.eligibilityAssessments.findMany({
    where: (t, { and, eq }) =>
      and(eq(t.userId, userId), eq(t.opportunityId, opportunityId)),
  });

  if (rows.length === 0) return null;
  return rows.sort((a, b) => b.computedAt.getTime() - a.computedAt.getTime())[0];
}
