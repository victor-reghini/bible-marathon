import type { EnrollmentStatus, PlanEnrollment } from "../entities/enrollment";

export interface CreateEnrollmentInput {
  userId: string;
  planId: string;
  translationId: string;
  startDate: string;
  targetEndDate: string | null;
  isDated: boolean;
}

export interface UpdateEnrollmentInput {
  translationId?: string;
  startDate?: string;
  targetEndDate?: string | null;
  isDated?: boolean;
  status?: EnrollmentStatus;
  scheduleOverrides?: Record<string, string>;
}

export interface EnrollmentRepository {
  findById(id: string): Promise<PlanEnrollment | null>;
  findByUserId(userId: string): Promise<PlanEnrollment[]>;
  findByPlanIds(planIds: string[]): Promise<PlanEnrollment[]>;
  create(input: CreateEnrollmentInput): Promise<PlanEnrollment>;
  update(id: string, input: UpdateEnrollmentInput): Promise<PlanEnrollment>;
  delete(id: string): Promise<void>;
  deleteByUserId(userId: string): Promise<number>;
}
