import { deepseek, DEEPSEEK_MODEL } from "./client";
import { generateObject, generateText, streamText } from "ai";
import { readinessPlanSchema, type ReadinessPlan } from "./schemas";
import type { ProfileSnapshot } from "@/modules/profiles/types";
import type { EligibilityAssessmentResult } from "@/modules/eligibility/types";

interface ReadinessInput {
  profile: ProfileSnapshot;
  opportunityTitle: string;
  opportunityDescription: string | null;
  eligibilityResult: EligibilityAssessmentResult;
}

interface ExplanationInput {
  profile: ProfileSnapshot;
  opportunityTitle: string;
  eligibilityResult: EligibilityAssessmentResult;
}

function buildReadinessPrompt(input: ReadinessInput): string {
  return `You are a career readiness assistant for Nigerian university students and recent graduates.

Your job is to generate a practical readiness plan to help the user prepare for this opportunity.

RULES — strictly follow these:
- Do NOT decide eligibility. That has already been computed.
- Do NOT invent requirements, deadlines, funding amounts, or nationality rules.
- Do NOT guarantee admission, selection, jobs, awards or visas.
- Base all tasks on the opportunity facts and profile gaps provided below.
- Label tasks that are general advice (not from official requirements) clearly in the description.

OPPORTUNITY: ${input.opportunityTitle}
DESCRIPTION: ${input.opportunityDescription ?? "Not provided"}

USER PROFILE SUMMARY:
- Academic level: ${input.profile.academicLevel ?? "Not stated"}
- Field: ${input.profile.courseField ?? "Not stated"}
- Nationality: ${input.profile.nationality ?? "Not stated"}
- Skills listed: ${input.profile.skills.join(", ") || "None"}
- Career goals: ${input.profile.careerGoals ?? "Not stated"}

ELIGIBILITY RESULT: ${input.eligibilityResult.overallOutcome}
CRITERION OUTCOMES:
${input.eligibilityResult.criterionResults
  .map((c) => `- ${c.result.toUpperCase()}: ${c.reason}`)
  .join("\n")}

Generate a JSON readiness plan with a brief summary and 3–8 practical tasks the user can take to strengthen their application or profile. Each task needs a title, description, and whether it comes from a verified requirement (isVerifiedRequirement: true/false).`;
}

export async function generateReadinessPlan(
  input: ReadinessInput
): Promise<ReadinessPlan> {
  const prompt = buildReadinessPrompt(input);

  // Try generateObject first (structured output)
  try {
    const result = await generateObject({
      model: deepseek(DEEPSEEK_MODEL),
      schema: readinessPlanSchema,
      prompt,
    });
    return result.object;
  } catch {
    // Fallback: generateText + Zod parse
    const result = await generateText({
      model: deepseek(DEEPSEEK_MODEL),
      prompt: prompt + "\n\nRespond with valid JSON only. No markdown, no explanation outside the JSON.",
    });

    const json = result.text.trim().replace(/^```json\n?/, "").replace(/\n?```$/, "");
    const parsed = readinessPlanSchema.safeParse(JSON.parse(json));
    if (!parsed.success) {
      throw new Error("AI returned invalid plan structure.");
    }
    return parsed.data;
  }
}

export function streamEligibilityExplanation(input: ExplanationInput) {
  const prompt = `You are a helpful advisor for Nigerian students applying for opportunities abroad and locally.

Explain the eligibility result below in plain, friendly language. Do NOT change the result — just explain it.

OPPORTUNITY: ${input.opportunityTitle}
ELIGIBILITY RESULT: ${input.eligibilityResult.overallOutcome}

CRITERION BREAKDOWN:
${input.eligibilityResult.criterionResults
  .map((c) => `- ${c.result.toUpperCase()}: ${c.reason}`)
  .join("\n")}

USER PROFILE:
- Academic level: ${input.profile.academicLevel ?? "Not stated"}
- Nationality: ${input.profile.nationality ?? "Not stated"}
- Field: ${input.profile.courseField ?? "Not stated"}

Write 2-3 short paragraphs: what the result means, what criteria were met or missing, and what the user can do next. Do not invent facts.`;

  return streamText({
    model: deepseek(DEEPSEEK_MODEL),
    prompt,
  });
}
