import type { z } from "zod";
import type { BibleBook, CanonType } from "@/domain/entities/bible";
import type { ReadingPlanWithItems } from "@/domain/entities/reading-plan";
import { DomainError } from "@/domain/errors/domain-error";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import type { EnrollmentRepository } from "@/domain/repositories/enrollment.repository";
import type {
  CreatePlanItemInput,
  ReadingPlanRepository,
} from "@/domain/repositories/reading-plan.repository";
import { PlanScheduleService } from "@/domain/services/plan-schedule.service";
import {
  formatBibleReference,
  validateChapterRangeForCanon,
} from "@/domain/value-objects/bible-reference";
import { addDaysIso } from "@/domain/value-objects/date-utils";
import type { CreatePlanSchema } from "../dtos/schemas";

export type CreatePlanDto = z.infer<typeof CreatePlanSchema>;

export class CreatePlanUseCase {
  constructor(
    private readonly planRepo: ReadingPlanRepository,
    private readonly bibleRepo: BibleRepository,
    private readonly enrollmentRepo: EnrollmentRepository,
    private readonly scheduleService = new PlanScheduleService(),
  ) {}

  async execute(userId: string, dto: CreatePlanDto): Promise<{
    planWithItems: ReadingPlanWithItems;
    enrollmentId: string | null;
  }> {
    const allBooks = await this.bibleRepo.findAllBooks();
    const bookMap = new Map<string, BibleBook>(allBooks.map((b) => [b.id, b]));
    const canonForGeneration: CanonType =
      dto.canonScope === "catholic_73" ? "catholic_73" : "protestant_66";

    let items: CreatePlanItemInput[] = [];
    let totalDays: number | null = null;

    if (dto.mode === "by_books") {
      if (!dto.bookIds || dto.bookIds.length === 0) {
        throw new DomainError(
          "Selecione pelo menos um livro para o plano por livros.",
          "VALIDATION_ERROR",
        );
      }
      const orderedBooks = dto.bookIds
        .map((id) => bookMap.get(id))
        .filter((b): b is BibleBook => Boolean(b));

      const effectiveCanon: CanonType =
        orderedBooks.some((b) => b.isDeuterocanonical)
          ? "catholic_73"
          : canonForGeneration;

      const generated = this.scheduleService.generateByBooksSchedule({
        books: orderedBooks,
        canon: effectiveCanon,
        isDated: dto.isDated,
        totalDays: dto.totalDays,
        chaptersPerDay: dto.chaptersPerDay,
        splitChaptersIndividually: dto.splitChaptersIndividually,
      });
      items = generated.items;
      totalDays = generated.totalDays;
    } else if (dto.mode === "interleaved") {
      if (!dto.tracks || dto.tracks.length === 0) {
        throw new DomainError(
          "Adicione pelo menos uma trilha de livros para intercalar.",
          "VALIDATION_ERROR",
        );
      }
      const tracks = dto.tracks.map((trackIds) =>
        trackIds
          .map((id) => bookMap.get(id))
          .filter((b): b is BibleBook => Boolean(b)),
      );
      const hasDeuterocanonical = tracks.some((t) =>
        t.some((b) => b.isDeuterocanonical),
      );
      const effectiveCanon: CanonType = hasDeuterocanonical
        ? "catholic_73"
        : canonForGeneration;

      const generated = this.scheduleService.generateInterleavedSchedule({
        tracks,
        canon: effectiveCanon,
        isDated: dto.isDated,
        totalDays: dto.totalDays,
        splitChaptersIndividually: dto.splitChaptersIndividually,
      });
      items = generated.items;
      totalDays = generated.totalDays;
    } else {
      // by_chapters (personalizado com capítulos e versículos opcionais)
      if (!dto.customItems || dto.customItems.length === 0) {
        throw new DomainError(
          "Adicione pelo menos um trecho de leitura ao plano personalizado.",
          "VALIDATION_ERROR",
        );
      }

      let maxDay = 0;
      items = dto.customItems.map((ci, idx) => {
        const book = bookMap.get(ci.bookId);
        if (!book) {
          throw new DomainError(
            `Livro não encontrado: ${ci.bookId}`,
            "VALIDATION_ERROR",
          );
        }
        const validationCanon: CanonType = book.isDeuterocanonical || ci.chapterEnd > book.chaptersProtestant
          ? "catholic_73"
          : canonForGeneration;
        validateChapterRangeForCanon(book, ci.chapterStart, ci.chapterEnd, validationCanon);

        const dayNum = dto.isDated ? (ci.dayNumber ?? idx + 1) : null;
        if (dayNum && dayNum > maxDay) maxDay = dayNum;

        return {
          orderIndex: idx + 1,
          dayNumber: dayNum,
          bookId: book.id,
          chapterStart: ci.chapterStart,
          chapterEnd: ci.chapterEnd,
          verseStart: ci.verseStart ?? null,
          verseEnd: ci.verseEnd ?? null,
          label: formatBibleReference(
            book.name,
            ci.chapterStart,
            ci.chapterEnd,
            ci.verseStart,
            ci.verseEnd,
          ),
        };
      });

      totalDays = dto.isDated ? maxDay || 1 : null;
    }

    const planWithItems = await this.planRepo.create({
      ownerId: userId,
      title: dto.title,
      description: dto.description ?? "",
      mode: dto.mode,
      canonScope: dto.canonScope,
      isPublic: dto.isPublic,
      isSystem: false,
      isDated: dto.isDated,
      totalDays,
      items,
    });

    let enrollmentId: string | null = null;
    if (dto.autoEnroll) {
      const targetEndDate =
        planWithItems.plan.isDated && planWithItems.plan.totalDays
          ? addDaysIso(dto.autoEnroll.startDate, planWithItems.plan.totalDays - 1)
          : null;

      const enrollment = await this.enrollmentRepo.create({
        userId,
        planId: planWithItems.plan.id,
        translationId: dto.autoEnroll.translationId,
        startDate: dto.autoEnroll.startDate,
        targetEndDate,
        isDated: planWithItems.plan.isDated,
      });
      enrollmentId = enrollment.id;
    }

    return { planWithItems, enrollmentId };
  }
}
