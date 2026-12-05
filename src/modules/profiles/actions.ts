"use server";

import { db } from "@/db";
import { profiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { z } from "zod";
import { redirect } from "next/navigation";
import type { UpsertProfileInput } from "./types";

const profileSchema = z.object({
  userType: z.enum(["undergraduate", "recent_graduate"]).optional(),
  nationality: z.string().max(2).optional(),
  countryOfResidence: z.string().max(2).optional(),
  educationStatus: z.enum(["in_progress", "completed"]).optional(),
  institutionName: z.string().max(255).optional(),
  courseField: z.string().max(255).optional(),
  academicLevel: z.string().max(50).optional(),
  graduationYear: z.coerce.number().int().min(2000).max(2040).optional(),
  nyscStatus: z
    .enum(["not_applicable", "awaiting", "in_progress", "completed"])
    .optional(),
  careerGoals: z.string().max(2000).optional(),
});

export async function upsertProfileAction(formData: FormData): Promise<void> {
  const input: UpsertProfileInput = {
    userType: (formData.get("userType") as string) || undefined,
    nationality: (formData.get("nationality") as string) || undefined,
    countryOfResidence: (formData.get("countryOfResidence") as string) || undefined,
    educationStatus: (formData.get("educationStatus") as string) || undefined,
    institutionName: (formData.get("institutionName") as string) || undefined,
    courseField: (formData.get("courseField") as string) || undefined,
    academicLevel: (formData.get("academicLevel") as string) || undefined,
    graduationYear: formData.get("graduationYear") ? Number(formData.get("graduationYear")) : undefined,
    nyscStatus: (formData.get("nyscStatus") as string) || undefined,
    careerGoals: (formData.get("careerGoals") as string) || undefined,
  };
  await _upsertProfileAction(input);
  redirect("/dashboard/profile?saved=true");
}

async function _upsertProfileAction(input: UpsertProfileInput) {
  const session = await requireSession();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid profile data.", details: parsed.error.flatten() };
  }

  const existing = await db.query.profiles.findFirst({
    where: eq(profiles.userId, session.user.id),
  });

  if (existing) {
    await db
      .update(profiles)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(profiles.userId, session.user.id));
  } else {
    await db.insert(profiles).values({
      userId: session.user.id,
      ...parsed.data,
    });
  }

  return { success: true };
}
