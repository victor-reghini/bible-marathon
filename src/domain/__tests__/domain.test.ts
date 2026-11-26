import { describe, expect, it } from "vitest";
import type { BibleTranslation } from "@/domain/entities/bible";
import type { PlanEnrollment } from "@/domain/entities/enrollment";
import type { ReadingLog } from "@/domain/entities/reading-log";
import type { PlanItem } from "@/domain/entities/reading-plan";
import { CompletionForecastService } from "@/domain/services/completion-forecast.service";
import { PlanScheduleService } from "@/domain/services/plan-schedule.service";
import { ProgressCalculatorService } from "@/domain/services/progress-calculator.service";
import {
  expandChapters,
  formatBibleReference,
} from "@/domain/value-objects/bible-reference";
import { BIBLE_BOOKS_SEED } from "@/infrastructure/database/bible-data";

describe("BibleReference Value Object", () => {
  it("formats single chapter, chapter ranges, and verse ranges", () => {
    expect(formatBibleReference("Gênesis", 1, 1)).toBe("Gênesis 1");
    expect(formatBibleReference("Gênesis", 1, 3)).toBe("Gênesis 1-3");
    expect(formatBibleReference("Salmos", 23, 23, 1, 6)).toBe("Salmos 23:1-6");
    expect(formatBibleReference("João", 3, 3, 16, 16)).toBe("João 3:16");
    expect(formatBibleReference("Romanos", 8, 9, 28, 5)).toBe("Romanos 8:28-9:5");
  });

  it("expands chapter ranges into unique chapter keys", () => {
    expect(expandChapters("gen", 1, 3)).toEqual(["gen:1", "gen:2", "gen:3"]);
  });
});

describe("PlanScheduleService", () => {
  const service = new PlanScheduleService();
  const protestantBooks = BIBLE_BOOKS_SEED.filter((b) => b.chaptersProtestant > 0);
  const catholicBooks = BIBLE_BOOKS_SEED.filter((b) => b.chaptersCatholic > 0);

  it("generates a 365-day sequential plan covering all 1,189 protestant chapters", () => {
    const result = service.generateByBooksSchedule({
      books: protestantBooks,
      canon: "protestant_66",
      isDated: true,
      totalDays: 365,
    });

    expect(result.totalDays).toBe(365);
    const totalChapters = result.items.reduce(
      (sum, item) => sum + (item.chapterEnd - item.chapterStart + 1),
      0,
    );
    expect(totalChapters).toBe(1189);
    expect(result.items[0].dayNumber).toBe(1);
    expect(result.items[result.items.length - 1].dayNumber).toBe(365);
  });

  it("generates an interleaved plan mixing OT, Psalms/Proverbs, and NT on day 1", () => {
    const ot = protestantBooks.filter(
      (b) => b.testament === "old" && b.id !== "psa" && b.id !== "pro",
    );
    const wisdom = protestantBooks.filter((b) => b.id === "psa" || b.id === "pro");
    const nt = protestantBooks.filter((b) => b.testament === "new");

    const result = service.generateInterleavedSchedule({
      tracks: [ot, wisdom, nt],
      canon: "protestant_66",
      isDated: true,
      totalDays: 365,
    });

    const day1 = result.items.filter((i) => i.dayNumber === 1);
    expect(day1.length).toBeGreaterThanOrEqual(3);
    expect(day1.map((d) => d.bookId)).toEqual(["gen", "psa", "mat"]);
  });

  it("supports catholic 73-book canon with 1,328 chapters", () => {
    const result = service.generateByBooksSchedule({
      books: catholicBooks,
      canon: "catholic_73",
      isDated: true,
      totalDays: 365,
    });

    const totalChapters = result.items.reduce(
      (sum, item) => sum + (item.chapterEnd - item.chapterStart + 1),
      0,
    );
    expect(totalChapters).toBe(1328);
  });

  it("recalculates behind and ahead schedules with both strategies", () => {
    const enrollment: PlanEnrollment = {
      id: "enr-1",
      userId: "u-1",
      planId: "p-1",
      translationId: "t-1",
      startDate: "2026-11-01",
      targetEndDate: "2026-11-06",
      isDated: true,
      status: "active",
      scheduleOverrides: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const items: PlanItem[] = [1, 2, 3, 4, 5, 6].map((day) => ({
      id: `item-${day}`,
      planId: "p-1",
      orderIndex: day,
      dayNumber: day,
      bookId: "gen",
      chapterStart: day,
      chapterEnd: day,
      verseStart: null,
      verseEnd: null,
      label: `Gênesis ${day}`,
    }));

    // User only finished item-1, today is 2026-11-05 (behind!)
    const keepEnd = service.recalculateSchedule(
      enrollment,
      items,
      new Set(["item-1"]),
      "2026-11-05",
      "keep_end_date",
    );
    expect(keepEnd.newTargetEndDate).toBe("2026-11-06");
    expect(keepEnd.scheduleOverrides["item-2"]).toBe("2026-11-05");
    expect(keepEnd.scheduleOverrides["item-6"]).toBe("2026-11-06");

    const keepPace = service.recalculateSchedule(
      enrollment,
      items,
      new Set(["item-1"]),
      "2026-11-05",
      "keep_pace",
    );
    expect(keepPace.newTargetEndDate).toBe("2026-11-09");
    expect(keepPace.scheduleOverrides["item-2"]).toBe("2026-11-05");
    expect(keepPace.scheduleOverrides["item-6"]).toBe("2026-11-09");

    // User is ahead: completed 1..4 on 2026-11-02
    const aheadPace = service.recalculateSchedule(
      enrollment,
      items,
      new Set(["item-1", "item-2", "item-3", "item-4"]),
      "2026-11-02",
      "keep_pace",
    );
    expect(aheadPace.newTargetEndDate).toBe("2026-11-03");
  });
});

describe("CompletionForecastService", () => {
  const forecastService = new CompletionForecastService();

  const items: PlanItem[] = [1, 2, 3, 4].map((idx) => ({
    id: `i-${idx}`,
    planId: "p-1",
    orderIndex: idx,
    dayNumber: idx,
    bookId: "jhn",
    chapterStart: idx,
    chapterEnd: idx,
    verseStart: null,
    verseEnd: null,
    label: `João ${idx}`,
  }));

  it("detects behind schedule and projects completion date using actual pace", () => {
    const enrollment: PlanEnrollment = {
      id: "e-1",
      userId: "u-1",
      planId: "p-1",
      translationId: "t-1",
      startDate: "2026-11-01",
      targetEndDate: "2026-11-04",
      isDated: true,
      status: "active",
      scheduleOverrides: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const logs: ReadingLog[] = [
      {
        id: "l-1",
        userId: "u-1",
        enrollmentId: "e-1",
        planItemId: "i-1",
        translationId: "t-1",
        bookId: "jhn",
        chapterStart: 1,
        chapterEnd: 1,
        verseStart: null,
        verseEnd: null,
        readDate: "2026-11-01",
        mood: "peaceful",
        comment: "Boa leitura",
        source: "plan",
        createdAt: new Date(),
      },
    ];

    const forecast = forecastService.calculateForecast(
      enrollment,
      items,
      logs,
      "2026-11-04",
    );

    expect(forecast.percentComplete).toBe(25);
    expect(forecast.scheduleStatus).toBe("behind");
    expect(forecast.behindItemsCount).toBe(2); // i-2 (Nov 2), i-3 (Nov 3)
    expect(forecast.needsRecalculation).toBe(true);
    expect(forecast.paceBasis).toBe("actual_pace");
    expect(forecast.projectedEndDate).not.toBeNull();
  });

  it("calculates completion forecast for undated flexible plans", () => {
    const flexibleItems = items.map((i) => ({ ...i, dayNumber: null }));
    const enrollment: PlanEnrollment = {
      id: "e-2",
      userId: "u-1",
      planId: "p-2",
      translationId: "t-1",
      startDate: "2026-11-01",
      targetEndDate: null,
      isDated: false,
      status: "active",
      scheduleOverrides: {},
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const logs: ReadingLog[] = [
      {
        id: "l-1",
        userId: "u-1",
        enrollmentId: "e-2",
        planItemId: "i-1",
        translationId: "t-1",
        bookId: "jhn",
        chapterStart: 1,
        chapterEnd: 1,
        verseStart: null,
        verseEnd: null,
        readDate: "2026-11-01",
        mood: null,
        comment: null,
        source: "plan",
        createdAt: new Date(),
      },
      {
        id: "l-2",
        userId: "u-1",
        enrollmentId: "e-2",
        planItemId: "i-2",
        translationId: "t-1",
        bookId: "jhn",
        chapterStart: 2,
        chapterEnd: 2,
        verseStart: null,
        verseEnd: null,
        readDate: "2026-11-01",
        mood: null,
        comment: null,
        source: "plan",
        createdAt: new Date(),
      },
    ];

    const forecast = forecastService.calculateForecast(
      enrollment,
      flexibleItems,
      logs,
      "2026-11-01",
    );

    expect(forecast.scheduleStatus).toBe("flexible");
    expect(forecast.percentComplete).toBe(50);
    expect(forecast.averageItemsPerDay).toBe(2);
    expect(forecast.projectedEndDate).toBe("2026-11-01");
  });
});

describe("ProgressCalculatorService", () => {
  const calc = new ProgressCalculatorService();

  const nvi: BibleTranslation = {
    id: "t-nvi",
    code: "NVI",
    name: "Nova Versão Internacional",
    language: "pt-BR",
    canonType: "protestant_66",
    isCustom: false,
    ownerId: null,
  };

  const bj: BibleTranslation = {
    id: "t-bj",
    code: "BJ",
    name: "Bíblia de Jerusalém",
    language: "pt-BR",
    canonType: "catholic_73",
    isCustom: false,
    ownerId: null,
  };

  it("computes different totals for 66-book vs 73-book translations and deduplicates chapters", () => {
    const logs: ReadingLog[] = [
      {
        id: "1",
        userId: "u-1",
        enrollmentId: null,
        planItemId: null,
        translationId: "t-bj",
        bookId: "tob",
        chapterStart: 1,
        chapterEnd: 14,
        verseStart: null,
        verseEnd: null,
        readDate: "2026-11-24",
        mood: "grateful",
        comment: null,
        source: "manual",
        createdAt: new Date(),
      },
      {
        id: "2",
        userId: "u-1",
        enrollmentId: null,
        planItemId: null,
        translationId: "t-bj",
        bookId: "tob",
        chapterStart: 1,
        chapterEnd: 5,
        verseStart: null,
        verseEnd: null,
        readDate: "2026-11-25",
        mood: null,
        comment: null,
        source: "manual",
        createdAt: new Date(),
      },
      {
        id: "3",
        userId: "u-1",
        enrollmentId: null,
        planItemId: null,
        translationId: "t-nvi",
        bookId: "jud",
        chapterStart: 1,
        chapterEnd: 1,
        verseStart: null,
        verseEnd: null,
        readDate: "2026-11-26",
        mood: "inspired",
        comment: null,
        source: "manual",
        createdAt: new Date(),
      },
    ];

    const bjProgress = calc.calculateTranslationProgress(
      bj,
      BIBLE_BOOKS_SEED,
      logs,
      [{ enrollmentId: "e-1", planId: "p-1", planTitle: "Católica", completedAt: "2026-11-25" }],
      true,
    );
    expect(bjProgress.totalBooks).toBe(73);
    expect(bjProgress.totalChapters).toBe(1328);
    expect(bjProgress.chaptersRead).toBe(14);
    expect(bjProgress.booksCompleted).toBe(1); // Tobias 14/14
    expect(bjProgress.completedPlans).toHaveLength(1);

    const nviProgress = calc.calculateTranslationProgress(
      nvi,
      BIBLE_BOOKS_SEED,
      logs,
      [],
    );
    expect(nviProgress.totalBooks).toBe(66);
    expect(nviProgress.totalChapters).toBe(1189);
    expect(nviProgress.chaptersRead).toBe(1);
    expect(nviProgress.booksCompleted).toBe(1); // Judas 1/1
  });

  it("calculates reading streaks accurately", () => {
    const baseLog: Omit<ReadingLog, "id" | "readDate"> = {
      userId: "u-1",
      enrollmentId: null,
      planItemId: null,
      translationId: "t-nvi",
      bookId: "gen",
      chapterStart: 1,
      chapterEnd: 1,
      verseStart: null,
      verseEnd: null,
      mood: null,
      comment: null,
      source: "manual",
      createdAt: new Date(),
    };

    const logs: ReadingLog[] = [
      { ...baseLog, id: "1", readDate: "2026-11-24" },
      { ...baseLog, id: "2", readDate: "2026-11-25" },
      { ...baseLog, id: "3", readDate: "2026-11-26" },
    ];

    expect(calc.calculateReadingStreak(logs, "2026-11-26")).toBe(3);
    expect(calc.calculateReadingStreak(logs, "2026-11-27")).toBe(3);
    expect(calc.calculateReadingStreak(logs, "2026-11-28")).toBe(0);
  });
});
