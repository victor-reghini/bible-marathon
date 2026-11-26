import {
  getBookChaptersForCanon,
  isBookInCanon,
  type BibleBook,
  type BibleTranslation,
} from "../entities/bible";
import type { ReadingLog } from "../entities/reading-log";
import { expandChapters } from "../value-objects/bible-reference";
import { addDaysIso } from "../value-objects/date-utils";
import type {
  BookProgressItem,
  CompletedPlanInTranslation,
  TranslationProgressSummary,
} from "../value-objects/metrics";

export class ProgressCalculatorService {
  calculateTranslationProgress(
    translation: BibleTranslation,
    allBooks: BibleBook[],
    userLogs: ReadingLog[],
    completedPlans: CompletedPlanInTranslation[],
    includeBookBreakdown = false,
  ): TranslationProgressSummary {
    const canonBooks = allBooks
      .filter((b) => isBookInCanon(b, translation.canonType))
      .sort((a, b) => a.orderIndex - b.orderIndex);

    const bookChapterLimit = new Map<string, number>();
    let totalChapters = 0;
    for (const book of canonBooks) {
      const maxCh = getBookChaptersForCanon(book, translation.canonType);
      bookChapterLimit.set(book.id, maxCh);
      totalChapters += maxCh;
    }

    const readKeys = new Set<string>();
    const readByBook = new Map<string, Set<number>>();

    for (const log of userLogs) {
      if (log.translationId !== translation.id) continue;
      const limit = bookChapterLimit.get(log.bookId);
      if (!limit) continue;
      const chStart = Math.max(1, log.chapterStart);
      const chEnd = Math.min(limit, log.chapterEnd);
      if (chEnd < chStart) continue;

      for (const key of expandChapters(log.bookId, chStart, chEnd)) {
        readKeys.add(key);
      }

      let bookSet = readByBook.get(log.bookId);
      if (!bookSet) {
        bookSet = new Set<number>();
        readByBook.set(log.bookId, bookSet);
      }
      for (let ch = chStart; ch <= chEnd; ch++) {
        bookSet.add(ch);
      }
    }

    let booksCompleted = 0;
    const bookBreakdown: BookProgressItem[] = [];

    for (const book of canonBooks) {
      const bookTotal = bookChapterLimit.get(book.id) ?? 0;
      const bookReadCount = readByBook.get(book.id)?.size ?? 0;
      if (bookTotal > 0 && bookReadCount >= bookTotal) {
        booksCompleted++;
      }
      if (includeBookBreakdown) {
        bookBreakdown.push({
          bookId: book.id,
          bookName: book.name,
          abbrev: book.abbrev,
          testament: book.testament,
          isDeuterocanonical: book.isDeuterocanonical,
          chaptersRead: bookReadCount,
          totalChapters: bookTotal,
          percentage:
            bookTotal > 0 ? Math.round((bookReadCount / bookTotal) * 1000) / 10 : 0,
        });
      }
    }

    const chaptersRead = readKeys.size;
    const percentage =
      totalChapters > 0
        ? Math.round((chaptersRead / totalChapters) * 1000) / 10
        : 0;

    return {
      translationId: translation.id,
      code: translation.code,
      name: translation.name,
      canonType: translation.canonType,
      chaptersRead,
      totalChapters,
      percentage,
      booksCompleted,
      totalBooks: canonBooks.length,
      completedPlans,
      ...(includeBookBreakdown ? { bookBreakdown } : {}),
    };
  }

  countUniqueChaptersAcrossTranslations(logs: ReadingLog[]): number {
    const keys = new Set<string>();
    for (const log of logs) {
      if (log.chapterEnd < log.chapterStart) continue;
      for (const key of expandChapters(log.bookId, log.chapterStart, log.chapterEnd)) {
        keys.add(key);
      }
    }
    return keys.size;
  }

  calculateReadingStreak(logs: ReadingLog[], todayIso: string): number {
    if (logs.length === 0) return 0;
    const activeDates = new Set(logs.map((l) => l.readDate));

    let cursor = todayIso;
    if (!activeDates.has(cursor)) {
      const yesterday = addDaysIso(todayIso, -1);
      if (!activeDates.has(yesterday)) {
        return 0;
      }
      cursor = yesterday;
    }

    let streak = 0;
    while (activeDates.has(cursor)) {
      streak++;
      cursor = addDaysIso(cursor, -1);
    }
    return streak;
  }
}
