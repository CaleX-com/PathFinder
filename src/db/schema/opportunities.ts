import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  date,
} from "drizzle-orm/pg-core";
import { organizations } from "./organizations";
import { users } from "./users";

export const opportunityCategories = pgTable("opportunity_categories", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const opportunities = pgTable("opportunities", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  categoryId: uuid("category_id")
    .notNull()
    .references(() => opportunityCategories.id),
  organizationId: uuid("organization_id").references(() => organizations.id, {
    onDelete: "set null",
  }),
  lifecycleStatus: text("lifecycle_status").notNull().default("draft"),
  // 'draft' | 'under_review' | 'published_open' | 'upcoming'
  // 'closing_soon' | 'closed_expired' | 'needs_recheck' | 'archived'
  deliveryMode: text("delivery_mode"), // 'remote' | 'in_person' | 'hybrid'
  officialUrl: text("official_url"),
  applicationUrl: text("application_url"),
  deadline: timestamp("deadline", { withTimezone: true }),
  deadlineTimezone: text("deadline_timezone"),
  deadlineIsRolling: boolean("deadline_is_rolling").notNull().default(false),
  programmeStartDate: date("programme_start_date"),
  programmeEndDate: date("programme_end_date"),
  isSiwesRelevant: boolean("is_siwes_relevant").notNull().default(false),
  lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const opportunityLocations = pgTable("opportunity_locations", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  country: text("country"), // ISO 3166-1 alpha-2; null = remote/unspecified
  city: text("city"),
  isRemote: boolean("is_remote").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const applicantEligibility = pgTable("applicant_eligibility", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  restrictionType: text("restriction_type").notNull(), // 'nationality' | 'residence'
  countryCode: text("country_code"), // ISO 3166-1 alpha-2; null = unknown
  isIncluded: boolean("is_included").notNull(), // true = eligible; false = excluded
  evidenceState: text("evidence_state").notNull(), // 'confirmed' | 'unconfirmed' | 'unknown'
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type OpportunityCategory = typeof opportunityCategories.$inferSelect;
export type NewOpportunityCategory = typeof opportunityCategories.$inferInsert;
export type Opportunity = typeof opportunities.$inferSelect;
export type NewOpportunity = typeof opportunities.$inferInsert;
export type OpportunityLocation = typeof opportunityLocations.$inferSelect;
export type NewOpportunityLocation = typeof opportunityLocations.$inferInsert;
export type ApplicantEligibility = typeof applicantEligibility.$inferSelect;
export type NewApplicantEligibility = typeof applicantEligibility.$inferInsert;
