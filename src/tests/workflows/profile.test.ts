import { describe, it, expect } from "vitest";
import { computeRelevance } from "@/modules/matching/engine";
import type { MatchInput } from "@/modules/matching/types";

const baseInput: MatchInput = {
  profile: {
    userId: "user-1",
    userType: "undergraduate",
    nationality: "NG",
    countryOfResidence: "NG",
    educationStatus: "in_progress",
    institutionName: "University of Lagos",
    courseField: "Computer Science",
    academicLevel: "BSc",
    graduationYear: 2026,
    nyscStatus: "not_applicable",
    careerGoals: "I want to work in software engineering and AI research.",
    skills: ["JavaScript", "Python", "React", "SQL", "TypeScript"],
  },
  opportunity: {
    id: "opp-1",
    title: "Google Software Engineering Internship",
    categoryId: "cat-internship",
    deliveryMode: "in_person",
    deadline: new Date("2027-03-01"),
    isSiwesRelevant: false,
  },
};

describe("computeRelevance", () => {
  it("returns a score between 0 and 100", () => {
    const result = computeRelevance(baseInput);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it("returns factors array", () => {
    const result = computeRelevance(baseInput);
    expect(result.factors.length).toBeGreaterThan(0);
  });

  it("empty profile gives lower score than full profile", () => {
    const emptyProfile: MatchInput = {
      ...baseInput,
      profile: {
        ...baseInput.profile,
        courseField: null,
        skills: [],
        careerGoals: null,
        academicLevel: null,
        userType: null,
      },
    };
    const full = computeRelevance(baseInput);
    const empty = computeRelevance(emptyProfile);
    expect(full.score).toBeGreaterThan(empty.score);
  });

  it("factor labels never contain 'selection probability'", () => {
    const result = computeRelevance(baseInput);
    result.factors.forEach((f) => {
      expect(f.explanation.toLowerCase()).not.toContain("selection probability");
      expect(f.explanation.toLowerCase()).not.toContain("chance of admission");
    });
  });
});
