"use server";

import { db } from "@/db";
import { matchResults, opportunities } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { getProfileSnapshot } from "@/modules/profiles/queries";
import { computeRelevance } from "./engine";

export async function computeAndSaveMatch(opportunityId: string) {
  const session = await requireSession();
  const userId = session.user.id;

  const profile = await getProfileSnapshot(userId);
  if (!profile) return { error: "Profile not found." };

  const opportunity = await db.query.opportunities.findFirst({
    where: eq(opportunities.id, opportunityId),
  });
  if (!opportunity) return { error: "Opportunity not found." };

  const result = computeRelevance({
    profile,
    opportunity: {
      id: opportunity.id,
      title: opportunity.title,
      categoryId: opportunity.categoryId,
      deliveryMode: opportunity.deliveryMode,
      deadline: opportunity.deadline,
      isSiwesRelevant: opportunity.isSiwesRelevant,
    },
  });

  const [saved] = await db
    .insert(matchResults)
    .values({
      userId,
      opportunityId,
      score: result.score,
      factors: result.factors,
    })
    .returning();

  return { success: true, match: saved, result };
}
