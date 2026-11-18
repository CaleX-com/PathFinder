import { db } from "@/db";
import { opportunities, opportunityCategories, organizations } from "@/db/schema";
import { eq, and, or, ilike, gte, lte, inArray } from "drizzle-orm";
import type { OpportunityFilters } from "./types";

const PUBLIC_STATUSES = [
  "published_open",
  "upcoming",
  "closing_soon",
] as const;

export async function listPublishedOpportunities(filters: OpportunityFilters = {}) {
  const conditions = [inArray(opportunities.lifecycleStatus, [...PUBLIC_STATUSES])];

  if (filters.categoryId) {
    conditions.push(eq(opportunities.categoryId, filters.categoryId));
  }
  if (filters.deliveryMode) {
    conditions.push(eq(opportunities.deliveryMode, filters.deliveryMode));
  }
  if (filters.deadlineFrom) {
    conditions.push(gte(opportunities.deadline, filters.deadlineFrom));
  }
  if (filters.deadlineTo) {
    conditions.push(lte(opportunities.deadline, filters.deadlineTo));
  }
  if (filters.isSiwesRelevant) {
    conditions.push(eq(opportunities.isSiwesRelevant, true));
  }
  if (filters.keyword) {
    conditions.push(
      or(
        ilike(opportunities.title, `%${filters.keyword}%`),
        ilike(opportunities.description, `%${filters.keyword}%`)
      )!
    );
  }

  return db
    .select({
      id: opportunities.id,
      title: opportunities.title,
      slug: opportunities.slug,
      description: opportunities.description,
      lifecycleStatus: opportunities.lifecycleStatus,
      deliveryMode: opportunities.deliveryMode,
      deadline: opportunities.deadline,
      deadlineTimezone: opportunities.deadlineTimezone,
      isSiwesRelevant: opportunities.isSiwesRelevant,
      lastVerifiedAt: opportunities.lastVerifiedAt,
      categoryName: opportunityCategories.name,
    })
    .from(opportunities)
    .innerJoin(
      opportunityCategories,
      eq(opportunities.categoryId, opportunityCategories.id)
    )
    .where(and(...conditions))
    .orderBy(opportunities.deadline);
}

export async function getOpportunityBySlug(slug: string) {
  return db.query.opportunities.findFirst({
    where: and(
      eq(opportunities.slug, slug),
      inArray(opportunities.lifecycleStatus, [...PUBLIC_STATUSES])
    ),
  });
}

export async function getOpportunityById(id: string) {
  return db.query.opportunities.findFirst({
    where: eq(opportunities.id, id),
  });
}

export async function getAllCategories() {
  return db.select().from(opportunityCategories).orderBy(opportunityCategories.name);
}
