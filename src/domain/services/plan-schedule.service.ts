import { getBookChaptersForCanon, type BibleBook, type CanonType } from "../entities/bible";
import type { PlanEnrollment } from "../entities/enrollment";
import type { PlanItem } from "../entities/reading-plan";
import { DomainError } from "../errors/domain-error";
import type { CreatePlanItemInput } from "../repositories/reading-plan.repository";
import { formatBibleReference } from "../value-objects/bible-reference";
import { addDaysIso, diffDaysIso } from "../value-objects/date-utils";

interface ChapterUnit {
  book: BibleBook;
  chapter: number;
}

function expandBooksToChapters(books: BibleBook[], canon: CanonType): ChapterUnit[] {
  const units: ChapterUnit[] = [];
  for (const book of books) {
    const count = getBookChaptersForCanon(book, canon);
    for (let ch = 1; ch <= count; ch++) {
      units.push({ book, chapter: ch });
    }
  }
  return units;
}

function groupConsecutiveChapters(
  units: ChapterUnit[],
  dayNumber: number | null,
  startingOrderIndex: number,
  splitIndividually = false,
): CreatePlanItemInput[] {
  if (units.length === 0) return [];
  if (splitIndividually) {
    let order = startingOrderIndex;
    return units.map((u) => ({
      orderIndex: order++,
      dayNumber,
      bookId: u.book.id,
      chapterStart: u.chapter,
      chapterEnd: u.chapter,
      verseStart: null,
      verseEnd: null,
      label: formatBibleReference(u.book.name, u.chapter, u.chapter),
    }));
  }
  const items: CreatePlanItemInput[] = [];
  let currentBook = units[0].book;
  let chStart = units[0].chapter;
  let chEnd = units[0].chapter;
  let order = startingOrderIndex;

  for (let i = 1; i < units.length; i++) {
    const u = units[i];
    if (u.book.id === currentBook.id && u.chapter === chEnd + 1) {
      chEnd = u.chapter;
    } else {
      items.push({
        orderIndex: order++,
        dayNumber,
        bookId: currentBook.id,
        chapterStart: chStart,
        chapterEnd: chEnd,
        verseStart: null,
        verseEnd: null,
        label: formatBibleReference(currentBook.name, chStart, chEnd),
      });
      currentBook = u.book;
      chStart = u.chapter;
      chEnd = u.chapter;
    }
  }

  items.push({
    orderIndex: order++,
    dayNumber,
    bookId: currentBook.id,
    chapterStart: chStart,
    chapterEnd: chEnd,
    verseStart: null,
    verseEnd: null,
    label: formatBibleReference(currentBook.name, chStart, chEnd),
  });

  return items;
}

export interface GenerateByBooksInput {
  books: BibleBook[];
  canon: CanonType;
  isDated: boolean;
  totalDays?: number | null;
  chaptersPerDay?: number | null;
  splitChaptersIndividually?: boolean;
}

export interface GenerateInterleavedInput {
  tracks: BibleBook[][];
  canon: CanonType;
  isDated: boolean;
  totalDays?: number | null;
  splitChaptersIndividually?: boolean;
}

export type RecalculationStrategy = "keep_end_date" | "keep_pace";

export interface RecalculationResult {
  scheduleOverrides: Record<string, string>;
  newTargetEndDate: string | null;
}

export class PlanScheduleService {
  generateByBooksSchedule(input: GenerateByBooksInput): {
    items: CreatePlanItemInput[];
    totalDays: number | null;
  } {
    const chapters = expandBooksToChapters(input.books, input.canon);
    if (chapters.length === 0) {
      throw new DomainError(
        "Selecione pelo menos um livro válido para gerar o plano.",
        "VALIDATION_ERROR",
      );
    }

    if (input.chaptersPerDay && input.chaptersPerDay > 0) {
      const step = Math.floor(input.chaptersPerDay);
      const items: CreatePlanItemInput[] = [];
      let order = 1;
      let day = 1;
      for (let i = 0; i < chapters.length; i += step) {
        const chunk = chapters.slice(i, i + step);
        const grouped = groupConsecutiveChapters(
          chunk,
          input.isDated ? day : null,
          order,
          Boolean(input.splitChaptersIndividually),
        );
        items.push(...grouped);
        order += grouped.length;
        day++;
      }
      return {
        items,
        totalDays: input.isDated ? day - 1 : null,
      };
    }

    if (!input.isDated) {
      const items: CreatePlanItemInput[] = [];
      let order = 1;
      for (const unit of chapters) {
        items.push({
          orderIndex: order++,
          dayNumber: null,
          bookId: unit.book.id,
          chapterStart: unit.chapter,
          chapterEnd: unit.chapter,
          verseStart: null,
          verseEnd: null,
          label: formatBibleReference(unit.book.name, unit.chapter, unit.chapter),
        });
      }
      return { items, totalDays: null };
    }

    const requestedDays = input.totalDays && input.totalDays > 0 ? Math.floor(input.totalDays) : chapters.length;
    const effectiveDays = Math.min(requestedDays, chapters.length);
    const items: CreatePlanItemInput[] = [];
    let order = 1;

    for (let d = 1; d <= effectiveDays; d++) {
      const startIdx = Math.floor(((d - 1) * chapters.length) / effectiveDays);
      const endIdx = Math.floor((d * chapters.length) / effectiveDays);
      const slice = chapters.slice(startIdx, endIdx);
      if (slice.length === 0) continue;
      const grouped = groupConsecutiveChapters(
        slice,
        d,
        order,
        Boolean(input.splitChaptersIndividually),
      );
      items.push(...grouped);
      order += grouped.length;
    }

    return { items, totalDays: effectiveDays };
  }

  generateInterleavedSchedule(input: GenerateInterleavedInput): {
    items: CreatePlanItemInput[];
    totalDays: number | null;
  } {
    const trackUnits = input.tracks
      .map((track) => expandBooksToChapters(track, input.canon))
      .filter((units) => units.length > 0);

    if (trackUnits.length === 0) {
      throw new DomainError(
        "Adicione pelo menos uma trilha com livros válidos.",
        "VALIDATION_ERROR",
      );
    }

    const maxChapters = Math.max(...trackUnits.map((t) => t.length));
    const steps =
      input.totalDays && input.totalDays > 0
        ? Math.min(Math.floor(input.totalDays), maxChapters * trackUnits.length)
        : maxChapters;

    const items: CreatePlanItemInput[] = [];
    let order = 1;

    for (let d = 1; d <= steps; d++) {
      for (const units of trackUnits) {
        const startIdx = Math.ceil(((d - 1) * units.length) / steps);
        const endIdx = Math.ceil((d * units.length) / steps);
        const slice = units.slice(startIdx, endIdx);
        if (slice.length === 0) continue;
        const grouped = groupConsecutiveChapters(
          slice,
          input.isDated ? d : null,
          order,
          Boolean(input.splitChaptersIndividually),
        );
        items.push(...grouped);
        order += grouped.length;
      }
    }

    return {
      items,
      totalDays: input.isDated ? steps : null,
    };
  }

  getScheduledDateForItem(enrollment: PlanEnrollment, item: PlanItem): string | null {
    const override = enrollment.scheduleOverrides[item.id];
    if (override) return override;
    if (!enrollment.isDated || item.dayNumber == null) return null;
    return addDaysIso(enrollment.startDate, item.dayNumber - 1);
  }

  recalculateSchedule(
    enrollment: PlanEnrollment,
    items: PlanItem[],
    completedItemIds: Set<string>,
    todayIso: string,
    strategy: RecalculationStrategy,
  ): RecalculationResult {
    if (!enrollment.isDated) {
      throw new DomainError(
        "Apenas planos divididos por dias podem ter o cronograma recalculado.",
        "VALIDATION_ERROR",
      );
    }

    const sortedItems = [...items].sort((a, b) => a.orderIndex - b.orderIndex);
    const pendingItems = sortedItems.filter((item) => !completedItemIds.has(item.id));
    const nextOverrides: Record<string, string> = { ...enrollment.scheduleOverrides };

    if (pendingItems.length === 0) {
      return {
        scheduleOverrides: nextOverrides,
        newTargetEndDate: enrollment.targetEndDate,
      };
    }

    if (strategy === "keep_end_date") {
      const target =
        enrollment.targetEndDate && enrollment.targetEndDate >= todayIso
          ? enrollment.targetEndDate
          : todayIso;
      const spanDays = Math.max(1, diffDaysIso(todayIso, target) + 1);

      for (let i = 0; i < pendingItems.length; i++) {
        const dayOffset = Math.floor((i * spanDays) / pendingItems.length);
        nextOverrides[pendingItems[i].id] = addDaysIso(todayIso, dayOffset);
      }

      return {
        scheduleOverrides: nextOverrides,
        newTargetEndDate: target,
      };
    }

    // strategy === "keep_pace"
    const maxDayNumber = sortedItems.reduce(
      (max, item) => (item.dayNumber && item.dayNumber > max ? item.dayNumber : max),
      1,
    );
    const originalDays =
      enrollment.targetEndDate != null
        ? Math.max(1, diffDaysIso(enrollment.startDate, enrollment.targetEndDate) + 1)
        : maxDayNumber;

    const itemsPerDay = Math.max(sortedItems.length / originalDays, 0.2);

    let lastDate = todayIso;
    for (let i = 0; i < pendingItems.length; i++) {
      const dayOffset = Math.floor(i / itemsPerDay);
      const assignedDate = addDaysIso(todayIso, dayOffset);
      nextOverrides[pendingItems[i].id] = assignedDate;
      lastDate = assignedDate;
    }

    return {
      scheduleOverrides: nextOverrides,
      newTargetEndDate: lastDate,
    };
  }
}
