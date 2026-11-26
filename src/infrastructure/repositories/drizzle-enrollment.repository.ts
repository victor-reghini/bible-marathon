import { desc, eq, inArray } from "drizzle-orm";
import type { PlanEnrollment } from "@/domain/entities/enrollment";
import type {
  CreateEnrollmentInput,
  EnrollmentRepository,
  UpdateEnrollmentInput,
} from "@/domain/repositories/enrollment.repository";
import { getDb } from "../database/db";
import { planEnrollments } from "../database/schema";

const ENROLLMENT_COLUMNS = {
  id: planEnrollments.id,
  userId: planEnrollments.userId,
  planId: planEnrollments.planId,
  translationId: planEnrollments.translationId,
  startDate: planEnrollments.startDate,
  targetEndDate: planEnrollments.targetEndDate,
  isDated: planEnrollments.isDated,
  status: planEnrollments.status,
  scheduleOverrides: planEnrollments.scheduleOverrides,
  createdAt: planEnrollments.createdAt,
  updatedAt: planEnrollments.updatedAt,
};

export class DrizzleEnrollmentRepository implements EnrollmentRepository {
  async findById(id: string): Promise<PlanEnrollment | null> {
    const db = getDb();
    const rows = await db
      .select(ENROLLMENT_COLUMNS)
      .from(planEnrollments)
      .where(eq(planEnrollments.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async findByUserId(userId: string): Promise<PlanEnrollment[]> {
    const db = getDb();
    return db
      .select(ENROLLMENT_COLUMNS)
      .from(planEnrollments)
      .where(eq(planEnrollments.userId, userId))
      .orderBy(desc(planEnrollments.createdAt));
  }

  async findByPlanIds(planIds: string[]): Promise<PlanEnrollment[]> {
    if (planIds.length === 0) return [];
    const db = getDb();
    return db
      .select(ENROLLMENT_COLUMNS)
      .from(planEnrollments)
      .where(inArray(planEnrollments.planId, planIds));
  }

  async create(input: CreateEnrollmentInput): Promise<PlanEnrollment> {
    const db = getDb();
    const [row] = await db
      .insert(planEnrollments)
      .values({
        userId: input.userId,
        planId: input.planId,
        translationId: input.translationId,
        startDate: input.startDate,
        targetEndDate: input.targetEndDate,
        isDated: input.isDated,
        status: "active",
        scheduleOverrides: {},
      })
      .returning(ENROLLMENT_COLUMNS);
    return row;
  }

  async update(id: string, input: UpdateEnrollmentInput): Promise<PlanEnrollment> {
    const db = getDb();
    const [row] = await db
      .update(planEnrollments)
      .set({
        ...(input.translationId !== undefined ? { translationId: input.translationId } : {}),
        ...(input.startDate !== undefined ? { startDate: input.startDate } : {}),
        ...(input.targetEndDate !== undefined ? { targetEndDate: input.targetEndDate } : {}),
        ...(input.isDated !== undefined ? { isDated: input.isDated } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.scheduleOverrides !== undefined
          ? { scheduleOverrides: input.scheduleOverrides }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(planEnrollments.id, id))
      .returning(ENROLLMENT_COLUMNS);
    return row;
  }

  async delete(id: string): Promise<void> {
    const db = getDb();
    await db.delete(planEnrollments).where(eq(planEnrollments.id, id));
  }

  async deleteByUserId(userId: string): Promise<number> {
    const db = getDb();
    const deleted = await db
      .delete(planEnrollments)
      .where(eq(planEnrollments.userId, userId))
      .returning({ id: planEnrollments.id });
    return deleted.length;
  }
}
