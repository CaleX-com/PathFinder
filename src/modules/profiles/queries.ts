import { db } from "@/db";
import { profiles, userSkills, skills } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { ProfileSnapshot } from "./types";

export async function getProfile(userId: string) {
  return db.query.profiles.findFirst({
    where: eq(profiles.userId, userId),
  });
}

export async function getProfileSnapshot(userId: string): Promise<ProfileSnapshot | null> {
  const profile = await getProfile(userId);
  if (!profile) return null;

  const userSkillRows = await db
    .select({ name: skills.name })
    .from(userSkills)
    .innerJoin(skills, eq(userSkills.skillId, skills.id))
    .where(eq(userSkills.profileId, profile.id));

  return {
    userId,
    userType: profile.userType,
    nationality: profile.nationality,
    countryOfResidence: profile.countryOfResidence,
    educationStatus: profile.educationStatus,
    institutionName: profile.institutionName,
    courseField: profile.courseField,
    academicLevel: profile.academicLevel,
    graduationYear: profile.graduationYear,
    nyscStatus: profile.nyscStatus,
    careerGoals: profile.careerGoals,
    skills: userSkillRows.map((s) => s.name),
  };
}
