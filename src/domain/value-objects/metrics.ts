import type { CanonType } from "../entities/bible";
import type { EnrollmentStatus } from "../entities/enrollment";
import type { PlanMode } from "../entities/reading-plan";

export type ScheduleStatus = "on_track" | "ahead" | "behind" | "completed" | "flexible";
export type PaceBasis = "actual_pace" | "planned_pace" | "default_assumption" | "completed";

export interface CompletionForecast {
  completedItemsCount: number;
  totalItemsCount: number;
  remainingItemsCount: number;
  percentComplete: number;
  averageItemsPerDay: number;
  averageChaptersPerDay: number;
  projectedEndDate: string | null;
  plannedEndDate: string | null;
  scheduleStatus: ScheduleStatus;
  daysDelta: number; // positivo = adiantado em dias/etapas, negativo = atrasado
  behindItemsCount: number;
  aheadItemsCount: number;
  paceBasis: PaceBasis;
  needsRecalculation: boolean;
}

export interface PlanProgressSummary {
  enrollmentId: string;
  planId: string;
  planTitle: string;
  planMode: PlanMode;
  translationId: string;
  translationCode: string;
  translationName: string;
  status: EnrollmentStatus;
  isDated: boolean;
  startDate: string;
  targetEndDate: string | null;
  forecast: CompletionForecast;
}

export interface BookProgressItem {
  bookId: string;
  bookName: string;
  abbrev: string;
  testament: "old" | "deuterocanonical" | "new";
  isDeuterocanonical: boolean;
  chaptersRead: number;
  totalChapters: number;
  percentage: number;
}

export interface CompletedPlanInTranslation {
  enrollmentId: string;
  planId: string;
  planTitle: string;
  completedAt: string | null;
}

export interface TranslationProgressSummary {
  translationId: string;
  code: string;
  name: string;
  canonType: CanonType;
  chaptersRead: number;
  totalChapters: number;
  percentage: number;
  booksCompleted: number;
  totalBooks: number;
  completedPlans: CompletedPlanInTranslation[];
  bookBreakdown?: BookProgressItem[];
}

export interface TodayPlanItemSummary {
  enrollmentId: string;
  planId: string;
  planTitle: string;
  translationId: string;
  translationCode: string;
  planItemId: string;
  orderIndex: number;
  dayNumber: number | null;
  scheduledDate: string | null;
  bookId: string;
  bookName: string;
  chapterStart: number;
  chapterEnd: number;
  verseStart: number | null;
  verseEnd: number | null;
  label: string;
  isCompleted: boolean;
  isOverdue: boolean;
}

export interface DashboardMetrics {
  totalReadingsLogged: number;
  uniqueChaptersReadAllTranslations: number;
  readingsThisMonth: number;
  currentStreakDays: number;
  activePlansCount: number;
  completedPlansCount: number;
  planSummaries: PlanProgressSummary[];
  translationSummaries: TranslationProgressSummary[];
  todayItems: TodayPlanItemSummary[];
}
