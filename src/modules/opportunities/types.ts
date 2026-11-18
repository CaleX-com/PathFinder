export interface OpportunityFilters {
  categoryId?: string;
  deliveryMode?: string;
  deadlineFrom?: Date;
  deadlineTo?: Date;
  keyword?: string;
  destinationCountry?: string;
  isSiwesRelevant?: boolean;
}

export interface OpportunitySnapshot {
  id: string;
  title: string;
  categoryId: string;
  deliveryMode: string | null;
  deadline: Date | null;
  isSiwesRelevant: boolean;
}
