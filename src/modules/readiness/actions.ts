"use server";

import { db } from "@/db";
import { actionPlans, tasks, opportunities } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { getProfileSnapshot } from "@/modules/profiles/queries";
import { getLatestAssessment } from "@/modules/eligibility/actions";
import { generateReadinessPlan } from "@/lib/ai";

export async function generateAndSavePlan(opportunityId: string) {
  const session = await requireSession();
  const userId = session.user.id;

  const profile = await getProfileSnapshot(userId);
  if (!profile) {
    return { error: "Please complete your profile first." };
  }

  const opportunity = await db.query.opportunities.findFirst({
    where: eq(opportunities.id, opportunityId),
  });
  if (!opportunity) return { error: "Opportunity not found." };

  const assessment = await getLatestAssessment(userId, opportunityId);
  if (!assessment) {
    return { error: "Please check eligibility before generating a readiness plan." };
  }

  const criterionResults = assessment.criterionResults as import("@/modules/eligibility/types").CriterionEvaluation[];

  let aiPlan;
  try {
    aiPlan = await generateReadinessPlan({
      profile,
      opportunityTitle: opportunity.title,
      opportunityDescription: opportunity.description,
      eligibilityResult: {
        overallOutcome: assessment.overallOutcome as
          | "eligible"
          | "likely_eligible"
          | "needs_review"
          | "not_eligible",
        criterionResults,
        computedAt: assessment.computedAt,
      },
    });
  } catch {
    return { error: "AI service is currently unavailable. Please try again later." };
  }

  // Delete existing plan if any
  const existing = await db.query.actionPlans.findFirst({
    where: and(
      eq(actionPlans.userId, userId),
      eq(actionPlans.opportunityId, opportunityId)
    ),
  });
  if (existing) {
    await db.delete(tasks).where(eq(tasks.planId, existing.id));
    await db.delete(actionPlans).where(eq(actionPlans.id, existing.id));
  }

  const [plan] = await db
    .insert(actionPlans)
    .values({ userId, opportunityId })
    .returning();

  const taskRows = aiPlan.tasks.map((t, i) => ({
    planId: plan.id,
    title: t.title,
    description: t.description,
    isAiGenerated: true,
    isVerifiedRequirement: t.isVerifiedRequirement,
    isCompleted: false,
    sortOrder: i,
  }));

  await db.insert(tasks).values(taskRows);

  return { success: true, planId: plan.id, summary: aiPlan.summary };
}

export async function toggleTaskComplete(taskId: string, isCompleted: boolean) {
  const session = await requireSession();

  // Verify task belongs to the user via plan → action_plans → user_id
  const task = await db.query.tasks.findFirst({
    where: eq(tasks.id, taskId),
  });
  if (!task) return { error: "Task not found." };

  const plan = await db.query.actionPlans.findFirst({
    where: eq(actionPlans.id, task.planId),
  });
  if (!plan || plan.userId !== session.user.id) {
    return { error: "Not authorized." };
  }

  await db
    .update(tasks)
    .set({ isCompleted, updatedAt: new Date() })
    .where(eq(tasks.id, taskId));

  return { success: true };
}

export async function getPlan(opportunityId: string) {
  const session = await requireSession();

  const plan = await db.query.actionPlans.findFirst({
    where: and(
      eq(actionPlans.userId, session.user.id),
      eq(actionPlans.opportunityId, opportunityId)
    ),
  });
  if (!plan) return null;

  const planTasks = await db.query.tasks.findMany({
    where: eq(tasks.planId, plan.id),
  });

  return { plan, tasks: planTasks.sort((a, b) => a.sortOrder - b.sortOrder) };
}
