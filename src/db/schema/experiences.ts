import { pgTable, uuid, text, date, timestamp } from "drizzle-orm/pg-core";
import { profiles } from "./profiles";

export const experiences = pgTable("experiences", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'work' | 'volunteer' | 'project' | 'research'
  title: text("title").notNull(),
  organization: text("organization"),
  startDate: date("start_date"),
  endDate: date("end_date"), // null = ongoing
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Experience = typeof experiences.$inferSelect;
export type NewExperience = typeof experiences.$inferInsert;
