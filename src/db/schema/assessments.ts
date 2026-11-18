import { pgTable, uuid, text, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";
import { opportunities } from "./opportunities";

export const eligibilityAssessments = pgTable("eligibility_assessments", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  overallOutcome: text("overall_outcome").notNull(),
  // 'eligible' | 'likely_eligible' | 'needs_review' | 'not_eligible'
  criterionResults: jsonb("criterion_results").notNull(),
  // array of { criterionId, result, reason }
  profileSnapshot: jsonb("profile_snapshot").notNull(),
  // profile state at time of assessment for audit
  computedAt: timestamp("computed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const matchResults = pgTable("match_results", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  score: integer("score").notNull(), // 0-100
  factors: jsonb("factors").notNull(),
  // array of { dimension, contribution, explanation }
  computedAt: timestamp("computed_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EligibilityAssessment = typeof eligibilityAssessments.$inferSelect;
export type NewEligibilityAssessment = typeof eligibilityAssessments.$inferInsert;
export type MatchResult = typeof matchResults.$inferSelect;
export type NewMatchResult = typeof matchResults.$inferInsert;
