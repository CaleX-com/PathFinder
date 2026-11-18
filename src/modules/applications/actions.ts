"use server";

import { db } from "@/db";
import { savedOpportunities, applicationRecords } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { z } from "zod";
import type { UpsertApplicationInput } from "./types";

const applicationSchema = z.object({
  opportunityId: z.string().uuid(),
  status: z.enum([
    "not_started",
    "in_progress",
    "submitted",
    "accepted",
    "rejected",
    "withdrawn",
  ]),
  notes: z.string().max(5000).optional(),
  appliedAt: z.string().optional(),
});

export async function saveOpportunityAction(opportunityId: string) {
  const session = await requireSession();

  await db
    .insert(savedOpportunities)
    .values({ userId: session.user.id, opportunityId })
    .onConflictDoNothing();

  return { success: true };
}

export async function unsaveOpportunityAction(opportunityId: string) {
  const session = await requireSession();

  await db
    .delete(savedOpportunities)
    .where(
      and(
        eq(savedOpportunities.userId, session.user.id),
        eq(savedOpportunities.opportunityId, opportunityId)
      )
    );

  return { success: true };
}

export async function upsertApplicationAction(input: UpsertApplicationInput) {
  const session = await requireSession();
  const parsed = applicationSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid application data.", details: parsed.error.flatten() };
  }

  const existing = await db.query.applicationRecords.findFirst({
    where: and(
      eq(applicationRecords.userId, session.user.id),
      eq(applicationRecords.opportunityId, parsed.data.opportunityId)
    ),
  });

  if (existing) {
    await db
      .update(applicationRecords)
      .set({
        status: parsed.data.status,
        notes: parsed.data.notes ?? existing.notes,
        appliedAt: parsed.data.appliedAt ?? existing.appliedAt,
        updatedAt: new Date(),
      })
      .where(eq(applicationRecords.id, existing.id));
  } else {
    await db.insert(applicationRecords).values({
      userId: session.user.id,
      opportunityId: parsed.data.opportunityId,
      status: parsed.data.status,
      notes: parsed.data.notes ?? null,
      appliedAt: parsed.data.appliedAt ?? null,
    });
  }

  return { success: true };
}
