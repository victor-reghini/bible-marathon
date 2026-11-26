import type { z } from "zod";
import type { ReadingLog } from "@/domain/entities/reading-log";
import { DomainError } from "@/domain/errors/domain-error";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import type { EnrollmentRepository } from "@/domain/repositories/enrollment.repository";
import type { ReadingLogRepository } from "@/domain/repositories/reading-log.repository";
import type { ReadingPlanRepository } from "@/domain/repositories/reading-plan.repository";
import { validateChapterRangeForCanon } from "@/domain/value-objects/bible-reference";
import type { CreateReadingLogSchema, UpdateReadingLogSchema } from "../dtos/schemas";

export type CreateReadingLogDto = z.infer<typeof CreateReadingLogSchema>;
export type UpdateReadingLogDto = z.infer<typeof UpdateReadingLogSchema>;

export class LogReadingUseCase {
  constructor(
    private readonly logRepo: ReadingLogRepository,
    private readonly enrollmentRepo: EnrollmentRepository,
    private readonly planRepo: ReadingPlanRepository,
    private readonly bibleRepo: BibleRepository,
  ) {}

  async create(userId: string, dto: CreateReadingLogDto): Promise<{
    log: ReadingLog;
    enrollmentCompleted: boolean;
  }> {
    const translation = await this.bibleRepo.findTranslationById(dto.translationId);
    if (!translation) {
      throw new DomainError("Tradução bíblica não encontrada.", "NOT_FOUND");
    }

    if (dto.source === "plan") {
      if (!dto.enrollmentId || !dto.planItemId) {
        throw new DomainError(
          "Informe a inscrição e a etapa do plano para registrar a leitura.",
          "VALIDATION_ERROR",
        );
      }
      const enrollment = await this.enrollmentRepo.findById(dto.enrollmentId);
      if (!enrollment || enrollment.userId !== userId) {
        throw new DomainError("Inscrição no plano não encontrada.", "NOT_FOUND");
      }

      const existing = await this.logRepo.findByEnrollmentAndItem(
        dto.enrollmentId,
        dto.planItemId,
      );
      if (existing) {
        return { log: existing, enrollmentCompleted: enrollment.status === "completed" };
      }

      const items = await this.planRepo.findItemsByPlanId(enrollment.planId);
      const item = items.find((i) => i.id === dto.planItemId);
      if (!item) {
        throw new DomainError("Etapa do plano não encontrada.", "NOT_FOUND");
      }

      const log = await this.logRepo.create({
        userId,
        enrollmentId: enrollment.id,
        planItemId: item.id,
        translationId: translation.id,
        bookId: item.bookId,
        chapterStart: item.chapterStart,
        chapterEnd: item.chapterEnd,
        verseStart: item.verseStart,
        verseEnd: item.verseEnd,
        readDate: dto.readDate,
        mood: dto.mood ?? null,
        comment: dto.comment?.trim() ? dto.comment.trim() : null,
        source: "plan",
      });

      const logsForEnrollment = await this.logRepo.findByEnrollmentId(enrollment.id);
      const completedItemIds = new Set(
        logsForEnrollment
          .map((l) => l.planItemId)
          .filter((id): id is string => Boolean(id)),
      );

      let enrollmentCompleted = false;
      if (items.length > 0 && items.every((i) => completedItemIds.has(i.id))) {
        await this.enrollmentRepo.update(enrollment.id, { status: "completed" });
        enrollmentCompleted = true;
      }

      return { log, enrollmentCompleted };
    }

    // Manual entry
    if (!dto.bookId || !dto.chapterStart) {
      throw new DomainError(
        "Selecione o livro e o capítulo inicial para registro manual.",
        "VALIDATION_ERROR",
      );
    }

    const books = await this.bibleRepo.findBooksByIds([dto.bookId]);
    const book = books[0];
    if (!book) {
      throw new DomainError("Livro bíblico não encontrado.", "NOT_FOUND");
    }

    const chapterStart = dto.chapterStart;
    const chapterEnd = dto.chapterEnd ?? chapterStart;
    validateChapterRangeForCanon(book, chapterStart, chapterEnd, translation.canonType);

    const log = await this.logRepo.create({
      userId,
      enrollmentId: null,
      planItemId: null,
      translationId: translation.id,
      bookId: book.id,
      chapterStart,
      chapterEnd,
      verseStart: dto.verseStart ?? null,
      verseEnd: dto.verseEnd ?? null,
      readDate: dto.readDate,
      mood: dto.mood ?? null,
      comment: dto.comment?.trim() ? dto.comment.trim() : null,
      source: "manual",
    });

    return { log, enrollmentCompleted: false };
  }

  async update(
    logId: string,
    userId: string,
    dto: UpdateReadingLogDto,
  ): Promise<ReadingLog> {
    const existing = await this.logRepo.findById(logId);
    if (!existing) {
      throw new DomainError("Registro de leitura não encontrado.", "NOT_FOUND");
    }
    if (existing.userId !== userId) {
      throw new DomainError("Acesso negado a este registro.", "FORBIDDEN");
    }

    return this.logRepo.update(logId, {
      mood: dto.mood,
      comment: dto.comment !== undefined ? (dto.comment?.trim() || null) : undefined,
      readDate: dto.readDate,
      translationId: dto.translationId,
    });
  }

  async delete(logId: string, userId: string): Promise<void> {
    const existing = await this.logRepo.findById(logId);
    if (!existing) {
      throw new DomainError("Registro de leitura não encontrado.", "NOT_FOUND");
    }
    if (existing.userId !== userId) {
      throw new DomainError("Acesso negado a este registro.", "FORBIDDEN");
    }

    await this.logRepo.delete(logId);

    if (existing.enrollmentId) {
      const enrollment = await this.enrollmentRepo.findById(existing.enrollmentId);
      if (enrollment && enrollment.status === "completed") {
        await this.enrollmentRepo.update(enrollment.id, { status: "active" });
      }
    }
  }
}
