export interface ReadinessPlanRecord {
  planId: string;
  opportunityId: string;
  summary: string;
  tasks: ReadinessTaskRecord[];
}

export interface ReadinessTaskRecord {
  id: string;
  title: string;
  description: string | null;
  isAiGenerated: boolean;
  isVerifiedRequirement: boolean;
  isCompleted: boolean;
  sortOrder: number;
}
