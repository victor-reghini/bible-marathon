export type EnrollmentStatus = "active" | "completed" | "paused";

export interface PlanEnrollment {
  id: string;
  userId: string;
  planId: string;
  translationId: string;
  startDate: string; // YYYY-MM-DD
  targetEndDate: string | null; // YYYY-MM-DD
  isDated: boolean;
  status: EnrollmentStatus;
  scheduleOverrides: Record<string, string>; // planItemId -> YYYY-MM-DD
  createdAt: Date;
  updatedAt: Date;
}
