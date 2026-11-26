import { and, asc, count, desc, eq, inArray, ne } from "drizzle-orm";
import type { PlanItem, ReadingPlan, ReadingPlanWithItems } from "@/domain/entities/reading-plan";
import type {
  CreatePlanInput,
  ReadingPlanRepository,
  UpdatePlanInput,
} from "@/domain/repositories/reading-plan.repository";
import { getDb } from "../database/db";
import {
  communityPlans,
  planEnrollments,
  planItems,
  readingPlans,
} from "../database/schema";

const PLAN_COLUMNS = {
  id: readingPlans.id,
  ownerId: readingPlans.ownerId,
  title: readingPlans.title,
  description: readingPlans.description,
  mode: readingPlans.mode,
  canonScope: readingPlans.canonScope,
  isPublic: readingPlans.isPublic,
  isSystem: readingPlans.isSystem,
  isDated: readingPlans.isDated,
  totalDays: readingPlans.totalDays,
  totalItems: readingPlans.totalItems,
  createdAt: readingPlans.createdAt,
  updatedAt: readingPlans.updatedAt,
};

const ITEM_COLUMNS = {
  id: planItems.id,
  planId: planItems.planId,
  orderIndex: planItems.orderIndex,
  dayNumber: planItems.dayNumber,
  bookId: planItems.bookId,
  chapterStart: planItems.chapterStart,
  chapterEnd: planItems.chapterEnd,
  verseStart: planItems.verseStart,
  verseEnd: planItems.verseEnd,
  label: planItems.label,
};

export class DrizzleReadingPlanRepository implements ReadingPlanRepository {
  async findById(id: string): Promise<ReadingPlan | null> {
    const db = getDb();
    const rows = await db
      .select(PLAN_COLUMNS)
      .from(readingPlans)
      .where(eq(readingPlans.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async findByIds(ids: string[]): Promise<ReadingPlan[]> {
    if (ids.length === 0) return [];
    const db = getDb();
    return db
      .select(PLAN_COLUMNS)
      .from(readingPlans)
      .where(inArray(readingPlans.id, ids));
  }

  async findItemsByPlanId(planId: string): Promise<PlanItem[]> {
    const db = getDb();
    return db
      .select(ITEM_COLUMNS)
      .from(planItems)
      .where(eq(planItems.planId, planId))
      .orderBy(asc(planItems.orderIndex));
  }

  async findByIdWithItems(id: string): Promise<ReadingPlanWithItems | null> {
    const plan = await this.findById(id);
    if (!plan) return null;
    const items = await this.findItemsByPlanId(id);
    return { plan, items };
  }

  async findPublicPlans(): Promise<ReadingPlan[]> {
    const db = getDb();
    return db
      .select(PLAN_COLUMNS)
      .from(readingPlans)
      .where(eq(readingPlans.isPublic, true))
      .orderBy(desc(readingPlans.isSystem), desc(readingPlans.createdAt));
  }

  async findByOwner(ownerId: string): Promise<ReadingPlan[]> {
    const db = getDb();
    return db
      .select(PLAN_COLUMNS)
      .from(readingPlans)
      .where(eq(readingPlans.ownerId, ownerId))
      .orderBy(desc(readingPlans.createdAt));
  }

  async countExternalEnrollments(planId: string, ownerId: string): Promise<number> {
    const db = getDb();
    const [row] = await db
      .select({ value: count() })
      .from(planEnrollments)
      .where(
        and(eq(planEnrollments.planId, planId), ne(planEnrollments.userId, ownerId)),
      );
    return Number(row?.value ?? 0);
  }

  async countCommunityShares(planId: string): Promise<number> {
    const db = getDb();
    const [row] = await db
      .select({ value: count() })
      .from(communityPlans)
      .where(eq(communityPlans.planId, planId));
    return Number(row?.value ?? 0);
  }

  async create(input: CreatePlanInput): Promise<ReadingPlanWithItems> {
    const db = getDb();
    const [plan] = await db
      .insert(readingPlans)
      .values({
        ownerId: input.ownerId,
        title: input.title,
        description: input.description,
        mode: input.mode,
        canonScope: input.canonScope,
        isPublic: input.isPublic,
        isSystem: input.isSystem,
        isDated: input.isDated,
        totalDays: input.totalDays,
        totalItems: input.items.length,
      })
      .returning(PLAN_COLUMNS);

    const insertedItems: PlanItem[] = [];
    const chunkSize = 200;
    for (let i = 0; i < input.items.length; i += chunkSize) {
      const chunk = input.items.slice(i, i + chunkSize).map((item) => ({
        planId: plan.id,
        orderIndex: item.orderIndex,
        dayNumber: item.dayNumber,
        bookId: item.bookId,
        chapterStart: item.chapterStart,
        chapterEnd: item.chapterEnd,
        verseStart: item.verseStart,
        verseEnd: item.verseEnd,
        label: item.label,
      }));
      const rows = await db.insert(planItems).values(chunk).returning(ITEM_COLUMNS);
      insertedItems.push(...rows);
    }

    insertedItems.sort((a, b) => a.orderIndex - b.orderIndex);
    return { plan, items: insertedItems };
  }

  async update(id: string, input: UpdatePlanInput): Promise<ReadingPlan> {
    const db = getDb();
    const [updated] = await db
      .update(readingPlans)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}),
        updatedAt: new Date(),
      })
      .where(eq(readingPlans.id, id))
      .returning(PLAN_COLUMNS);

    return updated;
  }

  async delete(id: string): Promise<void> {
    const db = getDb();
    await db.delete(readingPlans).where(eq(readingPlans.id, id));
  }

  async deleteByOwner(ownerId: string): Promise<number> {
    const db = getDb();
    const deleted = await db
      .delete(readingPlans)
      .where(
        and(eq(readingPlans.ownerId, ownerId), eq(readingPlans.isSystem, false)),
      )
      .returning({ id: readingPlans.id });
    return deleted.length;
  }
}
