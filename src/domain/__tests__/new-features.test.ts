import { describe, expect, it, vi } from "vitest";
import { SyncUserUseCase } from "@/application/use-cases/sync-user.use-case";
import type { BibleBook } from "@/domain/entities/bible";
import type { PlanEnrollment } from "@/domain/entities/enrollment";
import type { ReadingLog } from "@/domain/entities/reading-log";
import type { PlanItem, ReadingPlan } from "@/domain/entities/reading-plan";
import { ADMIN_EMAIL, type UserProfile } from "@/domain/entities/user";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import type { UserRepository } from "@/domain/repositories/user.repository";
import { CommunityMetricsService } from "@/domain/services/community-metrics.service";
import { PlanScheduleService } from "@/domain/services/plan-schedule.service";
import { BIBLE_BOOKS_SEED } from "@/infrastructure/database/bible-data";

describe("SyncUserUseCase (profile persistence & admin role)", () => {
  it("never overwrites saved displayName when Firebase JWT has stale name, and assigns admin to owner email", async () => {
    let savedUser: UserProfile | null = {
      id: "uid-1",
      email: ADMIN_EMAIL,
      displayName: "Victor Atualizado",
      role: "member",
      preferredLanguage: "pt",
      defaultTranslationId: null,
      termsAcceptedAt: null,
      privacyAcceptedAt: null,
      consentVersion: null,
      createdAt: new Date(),
    };

    const userRepo: UserRepository = {
      findById: vi.fn(async () => savedUser),
      findByIds: vi.fn(async () => (savedUser ? [savedUser] : [])),
      findAll: vi.fn(async () => []),
      upsert: vi.fn(async (input) => {
        const next: UserProfile = {
          ...(savedUser as UserProfile),
          ...input,
          role: input.role ?? "member",
          preferredLanguage: input.preferredLanguage ?? "pt",
        };
        savedUser = next;
        return next;
      }),
      updateProfile: vi.fn(),
      updateRole: vi.fn(),
      deleteById: vi.fn(),
    };

    const bibleRepo = {
      findTranslationByCode: vi.fn(async () => null),
    } as unknown as BibleRepository;

    const useCase = new SyncUserUseCase(userRepo, bibleRepo);
    const synced = await useCase.execute({
      id: "uid-1",
      email: ADMIN_EMAIL,
      displayName: "Nome Antigo do JWT",
    });

    expect(synced.displayName).toBe("Victor Atualizado");
    expect(synced.role).toBe("admin");
  });
});

describe("PlanScheduleService splitChaptersIndividually", () => {
  it("groups multiple separate chapter items on the same day when splitChaptersIndividually is true", () => {
    const service = new PlanScheduleService();
    const genesis = BIBLE_BOOKS_SEED.find((b) => b.id === "gen") as BibleBook;

    const result = service.generateByBooksSchedule({
      books: [genesis],
      canon: "protestant_66",
      isDated: true,
      chaptersPerDay: 3,
      splitChaptersIndividually: true,
    });

    const day1Items = result.items.filter((i) => i.dayNumber === 1);
    expect(day1Items.map((i) => i.label)).toEqual([
      "Gênesis 1",
      "Gênesis 2",
      "Gênesis 3",
    ]);
  });
});

describe("CommunityMetricsService", () => {
  it("calculates delay, punctuality, perseverance, and completion metrics for organizer", () => {
    const metricsService = new CommunityMetricsService();

    const plan: ReadingPlan = {
      id: "plan-1",
      ownerId: "org-1",
      title: "Plano Evangelhos",
      description: "",
      mode: "by_books",
      canonScope: "protestant_66",
      isPublic: true,
      isSystem: false,
      isDated: true,
      totalDays: 2,
      totalItems: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const items: PlanItem[] = [
      {
        id: "it-1",
        planId: "plan-1",
        orderIndex: 1,
        dayNumber: 1,
        bookId: "mat",
        chapterStart: 1,
        chapterEnd: 1,
        verseStart: null,
        verseEnd: null,
        label: "Mateus 1",
      },
      {
        id: "it-2",
        planId: "plan-1",
        orderIndex: 2,
        dayNumber: 2,
        bookId: "mat",
        chapterStart: 2,
        chapterEnd: 2,
        verseStart: null,
        verseEnd: null,
        label: "Mateus 2",
      },
    ];

    const enrollments: PlanEnrollment[] = [
      {
        id: "e-ontime",
        userId: "u-1",
        planId: "plan-1",
        translationId: "tr-1",
        startDate: "2026-11-25",
        targetEndDate: "2026-11-26",
        isDated: true,
        status: "completed",
        scheduleOverrides: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "e-behind",
        userId: "u-2",
        planId: "plan-1",
        translationId: "tr-1",
        startDate: "2026-11-20",
        targetEndDate: "2026-11-21",
        isDated: true,
        status: "active",
        scheduleOverrides: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const logsByUserId = new Map<string, ReadingLog[]>([
      [
        "u-1",
        [
          {
            id: "l-1",
            userId: "u-1",
            enrollmentId: "e-ontime",
            planItemId: "it-1",
            translationId: "tr-1",
            bookId: "mat",
            chapterStart: 1,
            chapterEnd: 1,
            verseStart: null,
            verseEnd: null,
            readDate: "2026-11-25",
            mood: null,
            comment: null,
            source: "plan",
            createdAt: new Date(),
          },
          {
            id: "l-2",
            userId: "u-1",
            enrollmentId: "e-ontime",
            planItemId: "it-2",
            translationId: "tr-1",
            bookId: "mat",
            chapterStart: 2,
            chapterEnd: 2,
            verseStart: null,
            verseEnd: null,
            readDate: "2026-11-26",
            mood: null,
            comment: null,
            source: "plan",
            createdAt: new Date(),
          },
        ],
      ],
      ["u-2", []],
    ]);

    const result = metricsService.calculateCommunityMetrics({
      members: [
        { communityId: "c-1", userId: "u-1", displayName: "Ana", joinedAt: new Date() },
        { communityId: "c-1", userId: "u-2", displayName: "Bruno", joinedAt: new Date() },
      ],
      sharedPlans: [plan],
      enrollments,
      itemsByPlanId: new Map([["plan-1", items]]),
      logsByUserId,
      todayIso: "2026-11-26",
    });

    expect(result.totalMembers).toBe(2);
    expect(result.participatingMembers).toBe(2);
    expect(result.onTimePercentage).toBe(50);
    expect(result.delayedPercentage).toBe(50);
    expect(result.perseverancePercentage).toBe(50);
    expect(result.planCompletionRate).toBe(50);
    expect(result.completedEnrollmentsCount).toBe(1);
  });
});
