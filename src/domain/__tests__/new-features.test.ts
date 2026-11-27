import { describe, expect, it, vi } from "vitest";
import { SyncUserUseCase } from "@/application/use-cases/sync-user.use-case";
import { ManageCommunitiesUseCase } from "@/application/use-cases/manage-communities.use-case";
import type { BibleBook } from "@/domain/entities/bible";
import type { Community } from "@/domain/entities/community";
import type { PlanEnrollment } from "@/domain/entities/enrollment";
import type { ReadingLog } from "@/domain/entities/reading-log";
import type { PlanItem, ReadingPlan } from "@/domain/entities/reading-plan";
import { ADMIN_EMAIL, type UserProfile } from "@/domain/entities/user";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import type { CommunityRepository } from "@/domain/repositories/community.repository";
import type { EnrollmentRepository } from "@/domain/repositories/enrollment.repository";
import type { ReadingLogRepository } from "@/domain/repositories/reading-log.repository";
import type { ReadingPlanRepository } from "@/domain/repositories/reading-plan.repository";
import type { UserRepository } from "@/domain/repositories/user.repository";
import { CommunityMetricsService } from "@/domain/services/community-metrics.service";
import { PlanScheduleService } from "@/domain/services/plan-schedule.service";
import {
  normalizePagination,
  paginateArray,
} from "@/domain/value-objects/pagination";
import { BIBLE_BOOKS_SEED } from "@/infrastructure/database/bible-data";
import { DICTIONARIES } from "@/presentation/i18n/dictionaries";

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
      findPaginated: vi.fn(async () => ({ users: [], total: 0 })),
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

describe("Pagination helper (paginateArray & normalizePagination)", () => {
  it("handles empty arrays and clamps out-of-range page and pageSize values", () => {
    const empty = paginateArray([], 3, 10);
    expect(empty.items).toEqual([]);
    expect(empty.pagination).toEqual({
      page: 1,
      pageSize: 10,
      totalItems: 0,
      totalPages: 1,
      hasPrevious: false,
      hasNext: false,
    });

    expect(normalizePagination(Number.NaN, 200, 15, 50)).toEqual({
      page: 1,
      pageSize: 50,
      offset: 0,
    });
    expect(normalizePagination(-2, 0, 15, 50)).toEqual({
      page: 1,
      pageSize: 15,
      offset: 0,
    });
  });

  it("slices exact pages cleanly and clamps page above totalPages", () => {
    const items = Array.from({ length: 25 }, (_, i) => i + 1);

    const p2 = paginateArray(items, 2, 10);
    expect(p2.items).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(p2.pagination).toEqual({
      page: 2,
      pageSize: 10,
      totalItems: 25,
      totalPages: 3,
      hasPrevious: true,
      hasNext: true,
    });

    const clamped = paginateArray(items, 99, 10);
    expect(clamped.items).toEqual([21, 22, 23, 24, 25]);
    expect(clamped.pagination.page).toBe(3);
    expect(clamped.pagination.hasPrevious).toBe(true);
    expect(clamped.pagination.hasNext).toBe(false);
  });
});

describe("ManageCommunitiesUseCase (public & private communities)", () => {
  function setupCommunitiesTest() {
    const communitiesStore = new Map<string, Community>([
      [
        "comm-public",
        {
          id: "comm-public",
          organizerId: "org-1",
          name: "Comunidade Pública",
          description: "Aberta",
          isPublic: true,
          inviteCode: "PUB12345",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      [
        "comm-private",
        {
          id: "comm-private",
          organizerId: "org-1",
          name: "Grupo Fechado",
          description: "Privado",
          isPublic: false,
          inviteCode: "PRIV9999",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
    ]);

    const memberships = new Set<string>(["comm-private:member-1"]);

    const communityRepo: CommunityRepository = {
      findById: vi.fn(async (id) => communitiesStore.get(id) ?? null),
      findByInviteCode: vi.fn(async (code) => {
        const target = code.trim().toUpperCase();
        return (
          Array.from(communitiesStore.values()).find(
            (c) => c.inviteCode === target,
          ) ?? null
        );
      }),
      findPublicOrMemberCommunities: vi.fn(async (userId) =>
        Array.from(communitiesStore.values()).filter(
          (c) =>
            c.isPublic ||
            (userId !== null &&
              (c.organizerId === userId || memberships.has(`${c.id}:${userId}`))),
        ),
      ),
      findByOrganizer: vi.fn(async () => []),
      create: vi.fn(),
      update: vi.fn(async (id, input) => {
        const current = communitiesStore.get(id) as Community;
        const updated: Community = {
          ...current,
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined
            ? { description: input.description }
            : {}),
          ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}),
          ...(input.inviteCode !== undefined
            ? { inviteCode: input.inviteCode.toUpperCase() }
            : {}),
          updatedAt: new Date(),
        };
        communitiesStore.set(id, updated);
        return updated;
      }),
      delete: vi.fn(),
      findMembers: vi.fn(async () => []),
      isMember: vi.fn(async (cid, uid) => memberships.has(`${cid}:${uid}`)),
      addMember: vi.fn(async (cid, uid) => {
        memberships.add(`${cid}:${uid}`);
      }),
      removeMember: vi.fn(),
      removeUserFromAllCommunities: vi.fn(),
      findPosts: vi.fn(async () => []),
      findPostById: vi.fn(async () => null),
      createPost: vi.fn(),
      deletePost: vi.fn(),
      findPostLikes: vi.fn(async () => []),
      togglePostLike: vi.fn(),
      findSharedPlans: vi.fn(async () => []),
      sharePlan: vi.fn(),
      unsharePlan: vi.fn(),
    };

    const userRepo = {
      findById: vi.fn(async (id: string) => ({
        id,
        email: `${id}@example.com`,
        displayName: id,
        role: id === "org-1" ? ("organizer" as const) : ("member" as const),
        preferredLanguage: "pt" as const,
        defaultTranslationId: null,
        termsAcceptedAt: null,
        privacyAcceptedAt: null,
        consentVersion: null,
        createdAt: new Date(),
      })),
      findByIds: vi.fn(async () => []),
    } as unknown as UserRepository;

    const planRepo = {
      findByIds: vi.fn(async () => []),
    } as unknown as ReadingPlanRepository;

    const enrollmentRepo = {
      findByUserId: vi.fn(async () => []),
    } as unknown as EnrollmentRepository;

    const logRepo = {} as unknown as ReadingLogRepository;

    const useCase = new ManageCommunitiesUseCase(
      communityRepo,
      userRepo,
      planRepo,
      enrollmentRepo,
      logRepo,
    );

    return { useCase, communitiesStore };
  }

  it("hides private communities from unauthenticated users and blocks non-member access", async () => {
    const { useCase } = setupCommunitiesTest();

    const guestList = await useCase.listCommunities(null);
    expect(guestList.map((c) => c.id)).toEqual(["comm-public"]);

    await expect(useCase.getCommunityDetail("comm-private", null)).rejects.toThrow(
      "privada",
    );
    await expect(
      useCase.getCommunityDetail("comm-private", "stranger"),
    ).rejects.toThrow("privada");
    await expect(
      useCase.joinCommunity("comm-private", "stranger"),
    ).rejects.toThrow("código de convite");

    await useCase.joinByInviteCode("PRIV9999", "stranger");
    const joinedDetail = await useCase.getCommunityDetail("comm-private", "stranger");
    expect(joinedDetail.isMember).toBe(true);
    // Invite code for private community is hidden from non-organizer members
    expect(joinedDetail.community.inviteCode).toBe("");

    const organizerDetail = await useCase.getCommunityDetail("comm-private", "org-1");
    expect(organizerDetail.community.inviteCode).toBe("PRIV9999");
  });

  it("allows only the organizer to switch public/private visibility and regenerate invite code", async () => {
    const { useCase } = setupCommunitiesTest();

    await expect(
      useCase.updateCommunity("comm-public", "member-1", { isPublic: false }),
    ).rejects.toThrow("organizador");

    const madePrivate = await useCase.updateCommunity("comm-public", "org-1", {
      isPublic: false,
    });
    expect(madePrivate.isPublic).toBe(false);

    const regenerated = await useCase.updateCommunity("comm-public", "org-1", {
      regenerateInviteCode: true,
      isPublic: true,
    });
    expect(regenerated.isPublic).toBe(true);
    expect(regenerated.inviteCode).not.toBe("PUB12345");
    expect(regenerated.inviteCode).toHaveLength(8);
  });
});

function collectLeafKeys(obj: unknown, prefix = ""): Array<[string, unknown]> {
  if (typeof obj !== "object" || obj === null) {
    return [[prefix, obj]];
  }
  const entries: Array<[string, unknown]> = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    entries.push(...collectLeafKeys(v, path));
  }
  return entries;
}

describe("i18n Dictionaries completeness", () => {
  it("defines identical non-empty keys and pagination placeholders across all 5 locales", () => {
    const baseLeaves = collectLeafKeys(DICTIONARIES.pt);
    const baseKeys = baseLeaves.map(([k]) => k).sort();

    for (const locale of ["pt", "en", "es", "it", "fr"] as const) {
      const dict = DICTIONARIES[locale];
      const leaves = collectLeafKeys(dict);
      const keys = leaves.map(([k]) => k).sort();

      expect(keys).toEqual(baseKeys);
      for (const [, val] of leaves) {
        expect(typeof val).toBe("string");
        expect(String(val).trim().length).toBeGreaterThan(0);
      }

      expect(dict.common.showingRange).toContain("{start}");
      expect(dict.common.showingRange).toContain("{end}");
      expect(dict.common.showingRange).toContain("{total}");
      expect(dict.common.pageOf).toContain("{page}");
      expect(dict.common.pageOf).toContain("{total}");
    }
  });
});
