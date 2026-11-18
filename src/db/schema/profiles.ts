import { pgTable, uuid, text, integer, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  userType: text("user_type"), // 'undergraduate' | 'recent_graduate'
  nationality: text("nationality"), // ISO 3166-1 alpha-2
  countryOfResidence: text("country_of_residence"), // ISO 3166-1 alpha-2
  educationStatus: text("education_status"), // 'in_progress' | 'completed'
  institutionName: text("institution_name"),
  courseField: text("course_field"),
  academicLevel: text("academic_level"), // 'ND' | 'HND' | 'BSc' | 'MSc' etc.
  graduationYear: integer("graduation_year"),
  nyscStatus: text("nysc_status"), // 'not_applicable' | 'awaiting' | 'in_progress' | 'completed'
  careerGoals: text("career_goals"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
