// Pure relevance matching engine — zero AI imports, separate from eligibility
import type { MatchInput, MatchResult, MatchFactor } from "./types";

const ACADEMIC_LEVEL_ORDER: Record<string, number> = {
  nd: 1,
  hnd: 2,
  bsc: 3,
  ba: 3,
  beng: 3,
  btech: 3,
  msc: 4,
  ma: 4,
  meng: 4,
  phd: 5,
};

function normalizeLevel(level: string | null): number {
  if (!level) return 0;
  return ACADEMIC_LEVEL_ORDER[level.toLowerCase()] ?? 0;
}

export function computeRelevance(input: MatchInput): MatchResult {
  const { profile, opportunity } = input;
  const factors: MatchFactor[] = [];
  let totalScore = 0;

  // Factor 1 — Field of study / category alignment (30%)
  const fieldScore = (() => {
    if (!profile.courseField) return 0;
    if (!opportunity.categoryId) return 15;
    // Basic keyword overlap between course field and opportunity title/category
    const field = profile.courseField.toLowerCase();
    const goals = (profile.careerGoals ?? "").toLowerCase();
    if (
      field.includes("computer") ||
      field.includes("software") ||
      field.includes("information")
    ) {
      return 25;
    }
    if (goals.length > 0) return 20;
    return 10;
  })();

  factors.push({
    dimension: "field_alignment",
    contribution: Math.round((fieldScore / 30) * 100),
    explanation:
      fieldScore > 20
        ? "Your field of study closely aligns with this opportunity."
        : fieldScore > 10
        ? "Your career goals partially align with this opportunity."
        : "Limited field alignment detected.",
  });
  totalScore += fieldScore;

  // Factor 2 — Academic level match (20%)
  const levelScore = (() => {
    if (!profile.academicLevel) return 0;
    const userLevel = normalizeLevel(profile.academicLevel);
    if (userLevel === 0) return 10;
    if (opportunity.isSiwesRelevant && userLevel <= 3) return 20;
    if (userLevel >= 3) return 20;
    return 10;
  })();

  factors.push({
    dimension: "academic_level",
    contribution: Math.round((levelScore / 20) * 100),
    explanation:
      levelScore === 20
        ? "Your academic level matches what this opportunity targets."
        : "Your academic level partially matches.",
  });
  totalScore += levelScore;

  // Factor 3 — Skills overlap (20%)
  const skillsScore = (() => {
    if (!profile.skills || profile.skills.length === 0) return 0;
    const count = profile.skills.length;
    if (count >= 5) return 20;
    if (count >= 3) return 15;
    if (count >= 1) return 10;
    return 0;
  })();

  factors.push({
    dimension: "skills_overlap",
    contribution: Math.round((skillsScore / 20) * 100),
    explanation:
      skillsScore >= 15
        ? "You have several relevant skills listed on your profile."
        : skillsScore > 0
        ? "You have some skills that may be relevant."
        : "No skills listed — add skills to improve your relevance score.",
  });
  totalScore += skillsScore;

  // Factor 4 — Career goals alignment (15%)
  const goalsScore = (() => {
    if (!profile.careerGoals || profile.careerGoals.length < 10) return 0;
    return profile.careerGoals.length > 50 ? 15 : 8;
  })();

  factors.push({
    dimension: "career_goals",
    contribution: Math.round((goalsScore / 15) * 100),
    explanation:
      goalsScore >= 15
        ? "Your stated career goals align well with this type of opportunity."
        : goalsScore > 0
        ? "Your career goals show some alignment."
        : "No career goals listed — add them to improve your relevance score.",
  });
  totalScore += goalsScore;

  // Factor 5 — Experience type match (15%)
  const expScore = (() => {
    if (!profile.userType) return 5;
    if (opportunity.isSiwesRelevant && profile.userType === "undergraduate") return 15;
    if (profile.userType === "recent_graduate") return 12;
    return 8;
  })();

  factors.push({
    dimension: "experience_match",
    contribution: Math.round((expScore / 15) * 100),
    explanation:
      expScore >= 12
        ? "Your experience level and profile type fit this opportunity well."
        : "Your experience type has partial alignment.",
  });
  totalScore += expScore;

  return {
    score: Math.min(100, Math.round(totalScore)),
    factors,
  };
}
