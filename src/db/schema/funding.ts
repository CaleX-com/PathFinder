import { pgTable, uuid, text, numeric, timestamp } from "drizzle-orm/pg-core";
import { opportunities } from "./opportunities";

export const fundingComponents = pgTable("funding_components", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  opportunityId: uuid("opportunity_id")
    .notNull()
    .references(() => opportunities.id, { onDelete: "cascade" }),
  componentType: text("component_type").notNull(),
  // 'tuition' | 'stipend' | 'salary' | 'accommodation' | 'travel' | 'fees' | 'other'
  amount: numeric("amount", { precision: 12, scale: 2 }), // null when unknown
  currency: text("currency"), // ISO 4217; null when unknown
  frequency: text("frequency"), // 'one_off' | 'monthly' | 'annual'; null when unknown
  evidenceState: text("evidence_state").notNull(),
  // 'confirmed' | 'unconfirmed' | 'unknown' | 'not_stated'
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type FundingComponent = typeof fundingComponents.$inferSelect;
export type NewFundingComponent = typeof fundingComponents.$inferInsert;
