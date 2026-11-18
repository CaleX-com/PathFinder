import { pgTable, uuid, text, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { opportunities } from "./opportunities";

export const eligibilityCriteria = pgTable("eligibility_criteria", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  criterionType: text("criterion_type").notNull(),
  // 'education_level' | 'nationality' | 'age' | 'gpa' | 'language'
  // 'experience_years' | 'document' | 'other'
  operator: text("operator"), // 'eq' | 'gte' | 'lte' | 'in' | 'not_in'; null if unstructured
  requiredValue: jsonb("required_value"), // machine-comparable value; null if unstructured
  displayText: text("display_text").notNull(), // human-readable criterion
  isMandatory: boolean("is_mandatory").notNull().default(true),
  needsReview: boolean("needs_review").notNull().default(false),
  sourceReference: text("source_reference"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EligibilityCriterion = typeof eligibilityCriteria.$inferSelect;
export type NewEligibilityCriterion = typeof eligibilityCriteria.$inferInsert;
