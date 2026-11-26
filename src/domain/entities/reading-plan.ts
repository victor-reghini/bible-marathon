import type { PlanCanonType } from "./bible";

export type PlanMode = "by_books" | "by_chapters" | "interleaved";

export interface ReadingPlan {
  id: string;
  ownerId: string | null;
  title: string;
  description: string;
  mode: PlanMode;
  canonScope: PlanCanonType;
  isPublic: boolean;
  isSystem: boolean;
  isDated: boolean;
  totalDays: number | null;
  totalItems: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlanItem {
  id: string;
  planId: string;
  orderIndex: number;
  dayNumber: number | null;
  bookId: string;
  chapterStart: number;
  chapterEnd: number;
  verseStart: number | null;
  verseEnd: number | null;
  label: string;
}

export interface ReadingPlanWithItems {
  plan: ReadingPlan;
  items: PlanItem[];
}
