import { z } from "zod";

export const readinessTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string(),
  isVerifiedRequirement: z.boolean(),
});

export const readinessPlanSchema = z.object({
  summary: z.string(),
  tasks: z.array(readinessTaskSchema).min(1).max(10),
});

export const eligibilityExplanationSchema = z.object({
  summary: z.string(),
  criterionExplanations: z.array(
    z.object({
      criterionId: z.string(),
      explanation: z.string(),
    })
  ),
  generalAdvice: z.string(),
});

export type ReadinessPlan = z.infer<typeof readinessPlanSchema>;
export type EligibilityExplanation = z.infer<typeof eligibilityExplanationSchema>;
