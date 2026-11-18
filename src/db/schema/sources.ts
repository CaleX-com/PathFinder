import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { opportunities } from "./opportunities";
import { users } from "./users";

export const opportunitySources = pgTable("opportunity_sources", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  sourceUrl: text("source_url").notNull(),
  sourceType: text("source_type").notNull(),
  // 'official_page' | 'email' | 'announcement' | 'other'
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull(),
  checkedBy: uuid("checked_by").references(() => users.id, {
    onDelete: "set null",
  }),
  evidenceNotes: text("evidence_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verificationEvents = pgTable("verification_events", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  reviewerId: uuid("reviewer_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  previousStatus: text("previous_status").notNull(),
  newStatus: text("new_status").notNull(),
  outcome: text("outcome").notNull(),
  // 'approved' | 'rejected' | 'flagged' | 'rechecked'
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // append-only — never updated or deleted
});

export type OpportunitySource = typeof opportunitySources.$inferSelect;
export type NewOpportunitySource = typeof opportunitySources.$inferInsert;
export type VerificationEvent = typeof verificationEvents.$inferSelect;
export type NewVerificationEvent = typeof verificationEvents.$inferInsert;
