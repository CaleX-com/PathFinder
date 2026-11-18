import { db } from "@/db";
import { opportunities, verificationEvents } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function getAllOpportunitiesForAdmin() {
  return db.query.opportunities.findMany({
    orderBy: desc(opportunities.createdAt),
  });
}

export async function getVerificationHistory(opportunityId: string) {
  return db.query.verificationEvents.findMany({
    where: eq(verificationEvents.opportunityId, opportunityId),
    orderBy: desc(verificationEvents.createdAt),
  });
}

export async function getOpportunitiesNeedingRecheck() {
  return db.query.opportunities.findMany({
    where: eq(opportunities.lifecycleStatus, "needs_recheck"),
  });
}
