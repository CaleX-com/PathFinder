import { createSupabaseServerClient } from "@/lib/auth/server";
import { getProfileSnapshot } from "@/modules/profiles/queries";
import { getLatestAssessment } from "@/modules/eligibility/actions";
import { streamEligibilityExplanation } from "@/lib/ai";
import { db } from "@/db";
import { opportunities } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  let body: { opportunityId?: string };
  try {
    body = await req.json();
  } catch {
    return new Response("Invalid request body", { status: 400 });
  }

  if (!body.opportunityId) {
    return new Response("opportunityId is required", { status: 400 });
  }

  const profile = await getProfileSnapshot(session.user.id);
  if (!profile) {
    return new Response("Profile not found", { status: 400 });
  }

  const opportunity = await db.query.opportunities.findFirst({
    where: eq(opportunities.id, body.opportunityId),
  });
  if (!opportunity) {
    return new Response("Opportunity not found", { status: 404 });
  }

  const assessment = await getLatestAssessment(session.user.id, body.opportunityId);
  if (!assessment) {
    return new Response("No eligibility assessment found. Please check eligibility first.", {
      status: 400,
    });
  }

  const criterionResults = assessment.criterionResults as import("@/modules/eligibility/types").CriterionEvaluation[];

  try {
    const result = streamEligibilityExplanation({
      profile,
      opportunityTitle: opportunity.title,
      eligibilityResult: {
        overallOutcome: assessment.overallOutcome as
          | "eligible"
          | "likely_eligible"
          | "needs_review"
          | "not_eligible",
        criterionResults,
        computedAt: assessment.computedAt,
      },
    });

    return result.toDataStreamResponse();
  } catch {
    return new Response(
      "AI service is currently unavailable. Your eligibility results are still accessible.",
      { status: 503 }
    );
  }
}
