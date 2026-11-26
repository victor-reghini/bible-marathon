import type { BibleBook, BibleTranslation } from "@/domain/entities/bible";
import type { MoodType } from "@/domain/entities/reading-log";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import type { EnrollmentRepository } from "@/domain/repositories/enrollment.repository";
import type { ReadingLogRepository } from "@/domain/repositories/reading-log.repository";
import type { ReadingPlanRepository } from "@/domain/repositories/reading-plan.repository";
import { ProgressCalculatorService } from "@/domain/services/progress-calculator.service";
import { formatBibleReference } from "@/domain/value-objects/bible-reference";
import type {
  CompletedPlanInTranslation,
  TranslationProgressSummary,
} from "@/domain/value-objects/metrics";
import {
  buildPaginationMeta,
  normalizePagination,
  type PaginationMeta,
} from "@/domain/value-objects/pagination";

export interface EnrichedReadingLogItem {
  id: string;
  readDate: string;
  source: "plan" | "manual";
  mood: MoodType | null;
  comment: string | null;
  bookId: string;
  bookName: string;
  reference: string;
  chapterStart: number;
  chapterEnd: number;
  verseStart: number | null;
  verseEnd: number | null;
  translationId: string;
  translationCode: string;
  translationName: string;
  enrollmentId: string | null;
  planTitle: string | null;
}

export class GetReadingHistoryUseCase {
  constructor(
    private readonly logRepo: ReadingLogRepository,
    private readonly bibleRepo: BibleRepository,
    private readonly enrollmentRepo: EnrollmentRepository,
    private readonly planRepo: ReadingPlanRepository,
    private readonly progressCalculator = new ProgressCalculatorService(),
  ) {}

  async execute(
    userId: string,
    filter?: {
      translationId?: string;
      mood?: MoodType;
      bookId?: string;
      page?: number;
      pageSize?: number;
    },
  ): Promise<{
    logs: EnrichedReadingLogItem[];
    pagination: PaginationMeta;
    translationDetails: TranslationProgressSummary[];
  }> {
    const { page, pageSize } = normalizePagination(
      filter?.page,
      filter?.pageSize,
      15,
      50,
    );
    const repoFilter = {
      translationId: filter?.translationId,
      mood: filter?.mood,
      bookId: filter?.bookId,
    };

    const totalItems = await this.logRepo.countByUserId(userId, repoFilter);
    const pagination = buildPaginationMeta(totalItems, page, pageSize);
    const clampedOffset = (pagination.page - 1) * pagination.pageSize;

    const [allLogs, filteredLogs, books, translations, enrollments] =
      await Promise.all([
        this.logRepo.findByUserId(userId),
        this.logRepo.findByUserId(userId, {
          ...repoFilter,
          limit: pagination.pageSize,
          offset: clampedOffset,
        }),
        this.bibleRepo.findAllBooks(),
        this.bibleRepo.findAllTranslationsForUser(userId),
        this.enrollmentRepo.findByUserId(userId),
      ]);

    const bookMap = new Map<string, BibleBook>(books.map((b) => [b.id, b]));
    const translationMap = new Map<string, BibleTranslation>(
      translations.map((t) => [t.id, t]),
    );

    const uniquePlanIds = Array.from(new Set(enrollments.map((e) => e.planId)));
    const plans = await Promise.all(
      uniquePlanIds.map((pid) => this.planRepo.findById(pid)),
    );
    const planTitleById = new Map<string, string>();
    for (const p of plans) {
      if (p) planTitleById.set(p.id, p.title);
    }

    const enrollmentPlanMap = new Map<string, string>();
    const completedByTranslation = new Map<string, CompletedPlanInTranslation[]>();
    for (const enr of enrollments) {
      const title = planTitleById.get(enr.planId) ?? "Plano de leitura";
      enrollmentPlanMap.set(enr.id, title);
      if (enr.status === "completed") {
        const arr = completedByTranslation.get(enr.translationId) ?? [];
        arr.push({
          enrollmentId: enr.id,
          planId: enr.planId,
          planTitle: title,
          completedAt: enr.updatedAt.toISOString().slice(0, 10),
        });
        completedByTranslation.set(enr.translationId, arr);
      }
    }

    const logs: EnrichedReadingLogItem[] = filteredLogs.map((l) => {
      const book = bookMap.get(l.bookId);
      const tr = translationMap.get(l.translationId);
      const bookName = book?.name ?? l.bookId;
      return {
        id: l.id,
        readDate: l.readDate,
        source: l.source,
        mood: l.mood,
        comment: l.comment,
        bookId: l.bookId,
        bookName,
        reference: formatBibleReference(
          bookName,
          l.chapterStart,
          l.chapterEnd,
          l.verseStart,
          l.verseEnd,
        ),
        chapterStart: l.chapterStart,
        chapterEnd: l.chapterEnd,
        verseStart: l.verseStart,
        verseEnd: l.verseEnd,
        translationId: l.translationId,
        translationCode: tr?.code ?? "-",
        translationName: tr?.name ?? "Tradução",
        enrollmentId: l.enrollmentId,
        planTitle: l.enrollmentId ? (enrollmentPlanMap.get(l.enrollmentId) ?? null) : null,
      };
    });

    const usedTranslationIds = new Set<string>([
      ...allLogs.map((l) => l.translationId),
      ...enrollments.map((e) => e.translationId),
    ]);

    const translationDetails: TranslationProgressSummary[] = [];
    for (const tid of usedTranslationIds) {
      const tr = translationMap.get(tid);
      if (!tr) continue;
      translationDetails.push(
        this.progressCalculator.calculateTranslationProgress(
          tr,
          books,
          allLogs,
          completedByTranslation.get(tid) ?? [],
          true,
        ),
      );
    }

    translationDetails.sort((a, b) => b.percentage - a.percentage);

    return { logs, pagination, translationDetails };
  }
}
