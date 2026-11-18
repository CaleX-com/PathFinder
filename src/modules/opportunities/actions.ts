"use server";

import { db } from "@/db";
import {
  opportunities,
  verificationEvents,
  opportunitySources,
  eligibilityCriteria,
  fundingComponents,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { z } from "zod";

const opportunitySchema = z.object({
  title: z.string().min(1).max(500),
  slug: z.string().min(1).max(200),
  description: z.string().optional(),
  categoryId: z.string().uuid(),
  organizationId: z.string().uuid().optional(),
  deliveryMode: z.enum(["remote", "in_person", "hybrid"]).optional(),
  officialUrl: z.string().url().optional(),
  applicationUrl: z.string().url().optional(),
  deadline: z.coerce.date().optional(),
  deadlineTimezone: z.string().optional(),
  deadlineIsRolling: z.boolean().default(false),
  isSiwesRelevant: z.boolean().default(false),
});

export async function createOpportunityAction(input: unknown) {
  const { session } = await requireAdmin();
  const parsed = opportunitySchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid opportunity data.", details: parsed.error.flatten() };
  }

  const [created] = await db
    .insert(opportunities)
    .values({ ...parsed.data, createdBy: session.user.id, lifecycleStatus: "draft" })
    .returning();

  return { success: true, id: created.id };
}

export async function updateOpportunityAction(id: string, input: unknown) {
  await requireAdmin();
  const parsed = opportunitySchema.partial().safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid data.", details: parsed.error.flatten() };
  }

  await db
    .update(opportunities)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(opportunities.id, id));

  return { success: true };
}

export async function transitionStatusAction(
  opportunityId: string,
  newStatus: string,
  notes?: string
) {
  const { session } = await requireAdmin();

  const opportunity = await db.query.opportunities.findFirst({
    where: eq(opportunities.id, opportunityId),
  });
  if (!opportunity) return { error: "Opportunity not found." };

  const previousStatus = opportunity.lifecycleStatus;

  await db
    .update(opportunities)
    .set({
      lifecycleStatus: newStatus,
      updatedAt: new Date(),
      lastVerifiedAt: newStatus === "published_open" ? new Date() : opportunity.lastVerifiedAt,
    })
    .where(eq(opportunities.id, opportunityId));

  await db.insert(verificationEvents).values({
    opportunityId,
    reviewerId: session.user.id,
    previousStatus,
    newStatus,
    outcome: newStatus === "published_open" ? "approved" : "rechecked",
    notes: notes ?? null,
  });

  return { success: true };
}

export async function addSourceAction(
  opportunityId: string,
  sourceUrl: string,
  sourceType: string,
  evidenceNotes?: string
) {
  const { session } = await requireAdmin();

  await db.insert(opportunitySources).values({
    opportunityId,
    sourceUrl,
    sourceType,
    checkedAt: new Date(),
    checkedBy: session.user.id,
    evidenceNotes: evidenceNotes ?? null,
  });

  return { success: true };
}

export async function addCriterionAction(
  opportunityId: string,
  input: {
    criterionType: string;
    operator?: string;
    requiredValue?: unknown;
    displayText: string;
    isMandatory: boolean;
    needsReview: boolean;
    sourceReference?: string;
  }
) {
  await requireAdmin();

  await db.insert(eligibilityCriteria).values({
    opportunityId,
    criterionType: input.criterionType,
    operator: input.operator ?? null,
    requiredValue: input.requiredValue ?? null,
    displayText: input.displayText,
    isMandatory: input.isMandatory,
    needsReview: input.needsReview,
    sourceReference: input.sourceReference ?? null,
  });

  return { success: true };
}

export async function addFundingComponentAction(
  opportunityId: string,
  input: {
    componentType: string;
    amount?: number;
    currency?: string;
    frequency?: string;
    evidenceState: string;
    notes?: string;
  }
) {
  await requireAdmin();

  await db.insert(fundingComponents).values({
    opportunityId,
    componentType: input.componentType,
    amount: input.amount?.toString() ?? null,
    currency: input.currency ?? null,
    frequency: input.frequency ?? null,
    evidenceState: input.evidenceState,
    notes: input.notes ?? null,
  });

  return { success: true };
}
