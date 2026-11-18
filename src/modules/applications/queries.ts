import { db } from "@/db";
import { savedOpportunities, applicationRecords, opportunities } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function getSavedOpportunities(userId: string) {
  return db
    .select({
      savedId: savedOpportunities.id,
      opportunityId: savedOpportunities.opportunityId,
      savedAt: savedOpportunities.createdAt,
      title: opportunities.title,
      slug: opportunities.slug,
      lifecycleStatus: opportunities.lifecycleStatus,
      deadline: opportunities.deadline,
    })
    .from(savedOpportunities)
    .innerJoin(
      opportunities,
      eq(savedOpportunities.opportunityId, opportunities.id)
    )
    .where(eq(savedOpportunities.userId, userId));
}

export async function getApplications(userId: string) {
  return db
    .select({
      applicationId: applicationRecords.id,
      opportunityId: applicationRecords.opportunityId,
      status: applicationRecords.status,
      appliedAt: applicationRecords.appliedAt,
      notes: applicationRecords.notes,
      updatedAt: applicationRecords.updatedAt,
      title: opportunities.title,
      slug: opportunities.slug,
    })
    .from(applicationRecords)
    .innerJoin(
      opportunities,
      eq(applicationRecords.opportunityId, opportunities.id)
    )
    .where(eq(applicationRecords.userId, userId));
}

export async function isSaved(userId: string, opportunityId: string) {
  const row = await db.query.savedOpportunities.findFirst({
    where: and(
      eq(savedOpportunities.userId, userId),
      eq(savedOpportunities.opportunityId, opportunityId)
    ),
  });
  return !!row;
}
