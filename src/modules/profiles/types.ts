export interface ProfileSnapshot {
  userId: string;
  userType: string | null;
  nationality: string | null;
  countryOfResidence: string | null;
  educationStatus: string | null;
  institutionName: string | null;
  courseField: string | null;
  academicLevel: string | null;
  graduationYear: number | null;
  nyscStatus: string | null;
  careerGoals: string | null;
  skills: string[];
}

export interface UpsertProfileInput {
  userType?: string;
  nationality?: string;
  countryOfResidence?: string;
  educationStatus?: string;
  institutionName?: string;
  courseField?: string;
  academicLevel?: string;
  graduationYear?: number;
  nyscStatus?: string;
  careerGoals?: string;
}
