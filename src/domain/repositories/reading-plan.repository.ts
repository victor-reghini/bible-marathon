import type { PlanCanonType } from "../entities/bible";
import type { PlanItem, PlanMode, ReadingPlan, ReadingPlanWithItems } from "../entities/reading-plan";

export interface CreatePlanItemInput {
  orderIndex: number;
  dayNumber: number | null;
  bookId: string;
  chapterStart: number;
  chapterEnd: number;
  verseStart: number | null;
  verseEnd: number | null;
  label: string;
}

export interface CreatePlanInput {
  ownerId: string | null;
  title: string;
  description: string;
  mode: PlanMode;
  canonScope: PlanCanonType;
  isPublic: boolean;
  isSystem: boolean;
  isDated: boolean;
  totalDays: number | null;
  items: CreatePlanItemInput[];
}

export interface UpdatePlanInput {
  title?: string;
  description?: string;
  isPublic?: boolean;
}

export interface ReadingPlanRepository {
  findById(id: string): Promise<ReadingPlan | null>;
  findByIds(ids: string[]): Promise<ReadingPlan[]>;
  findByIdWithItems(id: string): Promise<ReadingPlanWithItems | null>;
  findItemsByPlanId(planId: string): Promise<PlanItem[]>;
  findPublicPlans(): Promise<ReadingPlan[]>;
  findByOwner(ownerId: string): Promise<ReadingPlan[]>;
  countExternalEnrollments(planId: string, ownerId: string): Promise<number>;
  countCommunityShares(planId: string): Promise<number>;
  create(input: CreatePlanInput): Promise<ReadingPlanWithItems>;
  update(id: string, input: UpdatePlanInput): Promise<ReadingPlan>;
  delete(id: string): Promise<void>;
  deleteByOwner(ownerId: string): Promise<number>;
}
