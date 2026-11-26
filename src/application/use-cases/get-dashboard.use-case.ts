import type { BibleBook, BibleTranslation } from "@/domain/entities/bible";
import type { ReadingPlan } from "@/domain/entities/reading-plan";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import type { EnrollmentRepository } from "@/domain/repositories/enrollment.repository";
import type { ReadingLogRepository } from "@/domain/repositories/reading-log.repository";
import type { ReadingPlanRepository } from "@/domain/repositories/reading-plan.repository";
import { CompletionForecastService } from "@/domain/services/completion-forecast.service";
import { PlanScheduleService } from "@/domain/services/plan-schedule.service";
import { ProgressCalculatorService } from "@/domain/services/progress-calculator.service";
import { getTodayIsoLocal } from "@/domain/value-objects/date-utils";
import type {
  CompletedPlanInTranslation,
  DashboardMetrics,
  PlanProgressSummary,
  TodayPlanItemSummary,
  TranslationProgressSummary,
} from "@/domain/value-objects/metrics";

export class GetDashboardUseCase {
  constructor(
    private readonly enrollmentRepo: EnrollmentRepository,
    private readonly planRepo: ReadingPlanRepository,
    private readonly logRepo: ReadingLogRepository,
    private readonly bibleRepo: BibleRepository,
    private readonly scheduleService = new PlanScheduleService(),
    private readonly forecastService = new CompletionForecastService(),
    private readonly progressCalculator = new ProgressCalculatorService(),
  ) {}

  async execute(userId: string, todayIso = getTodayIsoLocal()): Promise<DashboardMetrics> {
    const [enrollments, logs, books, translations] = await Promise.all([
      this.enrollmentRepo.findByUserId(userId),
      this.logRepo.findByUserId(userId),
      this.bibleRepo.findAllBooks(),
      this.bibleRepo.findAllTranslationsForUser(userId),
    ]);

    const bookMap = new Map<string, BibleBook>(books.map((b) => [b.id, b]));
    const translationMap = new Map<string, BibleTranslation>(
      translations.map((t) => [t.id, t]),
    );

    const uniquePlanIds = Array.from(new Set(enrollments.map((e) => e.planId)));
    const planDetails = await Promise.all(
      uniquePlanIds.map((pid) => this.planRepo.findByIdWithItems(pid)),
    );
    const planMap = new Map<string, { plan: ReadingPlan; items: Awaited<ReturnType<ReadingPlanRepository["findItemsByPlanId"]>> }>();
    for (const detail of planDetails) {
      if (detail) {
        planMap.set(detail.plan.id, detail);
      }
    }

    const planSummaries: PlanProgressSummary[] = [];
    const todayItems: TodayPlanItemSummary[] = [];
    const completedPlansByTranslation = new Map<string, CompletedPlanInTranslation[]>();

    for (const enrollment of enrollments) {
      const planData = planMap.get(enrollment.planId);
      if (!planData) continue;

      const translation = translationMap.get(enrollment.translationId);
      const logsForEnrollment = logs.filter((l) => l.enrollmentId === enrollment.id);
      const forecast = this.forecastService.calculateForecast(
        enrollment,
        planData.items,
        logsForEnrollment,
        todayIso,
      );

      planSummaries.push({
        enrollmentId: enrollment.id,
        planId: planData.plan.id,
        planTitle: planData.plan.title,
        planMode: planData.plan.mode,
        translationId: enrollment.translationId,
        translationCode: translation?.code ?? "-",
        translationName: translation?.name ?? "Tradução",
        status: enrollment.status,
        isDated: enrollment.isDated,
        startDate: enrollment.startDate,
        targetEndDate: enrollment.targetEndDate,
        forecast,
      });

      if (enrollment.status === "completed" || forecast.scheduleStatus === "completed") {
        const list = completedPlansByTranslation.get(enrollment.translationId) ?? [];
        list.push({
          enrollmentId: enrollment.id,
          planId: planData.plan.id,
          planTitle: planData.plan.title,
          completedAt: forecast.projectedEndDate,
        });
        completedPlansByTranslation.set(enrollment.translationId, list);
      }

      if (enrollment.status === "active") {
        const completedIds = new Set(
          logsForEnrollment
            .map((l) => l.planItemId)
            .filter((id): id is string => Boolean(id)),
        );

        if (enrollment.isDated) {
          for (const item of planData.items) {
            const scheduledDate = this.scheduleService.getScheduledDateForItem(
              enrollment,
              item,
            );
            const isCompleted = completedIds.has(item.id);
            const isOverdue = Boolean(!isCompleted && scheduledDate && scheduledDate < todayIso);
            const isDueToday = scheduledDate === todayIso;

            if (isDueToday || isOverdue) {
              const book = bookMap.get(item.bookId);
              todayItems.push({
                enrollmentId: enrollment.id,
                planId: planData.plan.id,
                planTitle: planData.plan.title,
                translationId: enrollment.translationId,
                translationCode: translation?.code ?? "-",
                planItemId: item.id,
                orderIndex: item.orderIndex,
                dayNumber: item.dayNumber,
                scheduledDate,
                bookId: item.bookId,
                bookName: book?.name ?? item.bookId,
                chapterStart: item.chapterStart,
                chapterEnd: item.chapterEnd,
                verseStart: item.verseStart,
                verseEnd: item.verseEnd,
                label: item.label,
                isCompleted,
                isOverdue,
              });
            }
          }
        } else {
          // For undated flexible plans, expose the next up to 3 pending items
          const nextPending = planData.items
            .filter((i) => !completedIds.has(i.id))
            .slice(0, 3);
          for (const item of nextPending) {
            const book = bookMap.get(item.bookId);
            todayItems.push({
              enrollmentId: enrollment.id,
              planId: planData.plan.id,
              planTitle: planData.plan.title,
              translationId: enrollment.translationId,
              translationCode: translation?.code ?? "-",
              planItemId: item.id,
              orderIndex: item.orderIndex,
              dayNumber: item.dayNumber,
              scheduledDate: null,
              bookId: item.bookId,
              bookName: book?.name ?? item.bookId,
              chapterStart: item.chapterStart,
              chapterEnd: item.chapterEnd,
              verseStart: item.verseStart,
              verseEnd: item.verseEnd,
              label: item.label,
              isCompleted: false,
              isOverdue: false,
            });
          }
        }
      }
    }

    // Translations used in logs or enrollments
    const usedTranslationIds = new Set<string>([
      ...logs.map((l) => l.translationId),
      ...enrollments.map((e) => e.translationId),
    ]);

    const translationSummaries: TranslationProgressSummary[] = [];
    for (const tid of usedTranslationIds) {
      const translation = translationMap.get(tid);
      if (!translation) continue;
      translationSummaries.push(
        this.progressCalculator.calculateTranslationProgress(
          translation,
          books,
          logs,
          completedPlansByTranslation.get(tid) ?? [],
          false,
        ),
      );
    }

    translationSummaries.sort((a, b) => b.percentage - a.percentage);

    const monthPrefix = todayIso.slice(0, 7);
    const readingsThisMonth = logs.filter((l) =>
      l.readDate.startsWith(monthPrefix),
    ).length;

    return {
      totalReadingsLogged: logs.length,
      uniqueChaptersReadAllTranslations:
        this.progressCalculator.countUniqueChaptersAcrossTranslations(logs),
      readingsThisMonth,
      currentStreakDays: this.progressCalculator.calculateReadingStreak(logs, todayIso),
      activePlansCount: planSummaries.filter((p) => p.status === "active").length,
      completedPlansCount: planSummaries.filter(
        (p) => p.status === "completed" || p.forecast.scheduleStatus === "completed",
      ).length,
      planSummaries,
      translationSummaries,
      todayItems,
    };
  }
}
