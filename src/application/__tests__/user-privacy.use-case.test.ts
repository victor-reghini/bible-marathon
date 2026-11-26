import { describe, expect, it, vi } from "vitest";
import {
  CURRENT_LEGAL_VERSION,
  UserPrivacyUseCase,
} from "@/application/use-cases/user-privacy.use-case";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import type { EnrollmentRepository } from "@/domain/repositories/enrollment.repository";
import type { ReadingLogRepository } from "@/domain/repositories/reading-log.repository";
import type { ReadingPlanRepository } from "@/domain/repositories/reading-plan.repository";
import type { UserRepository } from "@/domain/repositories/user.repository";

function createMocks() {
  const calls: string[] = [];

  const userRepo: UserRepository = {
    findById: vi.fn(async (id: string) => ({
      id,
      email: "leitor@exemplo.com",
      displayName: "Leitor Teste",
      role: "member" as const,
      preferredLanguage: "pt" as const,
      defaultTranslationId: "tr-custom",
      termsAcceptedAt: new Date("2026-11-26T12:00:00Z"),
      privacyAcceptedAt: new Date("2026-11-26T12:00:00Z"),
      consentVersion: CURRENT_LEGAL_VERSION,
      createdAt: new Date("2026-11-26T12:00:00Z"),
    })),
    findByIds: vi.fn(async () => []),
    findAll: vi.fn(async () => []),
    findPaginated: vi.fn(async () => ({ users: [], total: 0 })),
    upsert: vi.fn(),
    updateProfile: vi.fn(async (id, data) => {
      calls.push("user.updateProfile");
      return {
        id,
        email: "leitor@exemplo.com",
        displayName: "Leitor Teste",
        role: "member" as const,
        preferredLanguage: "pt" as const,
        defaultTranslationId: data.defaultTranslationId ?? null,
        termsAcceptedAt: new Date(),
        privacyAcceptedAt: new Date(),
        consentVersion: CURRENT_LEGAL_VERSION,
        createdAt: new Date(),
      };
    }),
    updateRole: vi.fn(),
    deleteById: vi.fn(async () => {
      calls.push("user.deleteById");
    }),
  };

  const logRepo: ReadingLogRepository = {
    findById: vi.fn(),
    findByUserId: vi.fn(async () => []),
    countByUserId: vi.fn(async () => 0),
    findByUserIds: vi.fn(async () => []),
    findByEnrollmentId: vi.fn(),
    findByEnrollmentAndItem: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteByUserId: vi.fn(async () => {
      calls.push("log.deleteByUserId");
      return 5;
    }),
  };

  const enrollmentRepo: EnrollmentRepository = {
    findById: vi.fn(),
    findByUserId: vi.fn(async () => []),
    findByPlanIds: vi.fn(async () => []),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteByUserId: vi.fn(async () => {
      calls.push("enrollment.deleteByUserId");
      return 2;
    }),
  };

  const planRepo: ReadingPlanRepository = {
    findById: vi.fn(),
    findByIds: vi.fn(async () => []),
    findByIdWithItems: vi.fn(async () => null),
    findItemsByPlanId: vi.fn(),
    findPublicPlans: vi.fn(),
    findByOwner: vi.fn(async () => []),
    countExternalEnrollments: vi.fn(async () => 0),
    countCommunityShares: vi.fn(async () => 0),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteByOwner: vi.fn(async () => {
      calls.push("plan.deleteByOwner");
      return 1;
    }),
  };

  const bibleRepo: BibleRepository = {
    findAllBooks: vi.fn(),
    findBooksByIds: vi.fn(),
    findAllTranslationsForUser: vi.fn(async () => [
      {
        id: "tr-sys",
        code: "NVI",
        name: "NVI",
        language: "pt-BR",
        canonType: "protestant_66" as const,
        isCustom: false,
        ownerId: null,
      },
      {
        id: "tr-custom",
        code: "MINHA",
        name: "Minha Tradução",
        language: "pt-BR",
        canonType: "catholic_73" as const,
        isCustom: true,
        ownerId: "user-1",
      },
    ]),
    findTranslationById: vi.fn(),
    findTranslationByCode: vi.fn(),
    createCustomTranslation: vi.fn(),
    deleteCustomTranslationsByOwner: vi.fn(async () => {
      calls.push("bible.deleteCustomTranslationsByOwner");
      return 1;
    }),
    findFavoriteTranslationIds: vi.fn(async () => ["tr-sys"]),
    toggleFavoriteTranslation: vi.fn(async () => ({ favorited: true })),
    deleteFavoritesByUser: vi.fn(async () => {
      calls.push("bible.deleteFavoritesByUser");
    }),
  };

  return { calls, userRepo, logRepo, enrollmentRepo, planRepo, bibleRepo };
}

describe("UserPrivacyUseCase (LGPD)", () => {
  it("exports user profile, custom translations, plans, enrollments, and reading logs", async () => {
    const mocks = createMocks();
    const useCase = new UserPrivacyUseCase(
      mocks.userRepo,
      mocks.logRepo,
      mocks.enrollmentRepo,
      mocks.planRepo,
      mocks.bibleRepo,
    );

    const exported = await useCase.exportUserData("user-1");
    expect(exported.legalVersion).toBe(CURRENT_LEGAL_VERSION);
    expect(exported.profile?.email).toBe("leitor@exemplo.com");
    expect(exported.favoriteTranslationIds).toEqual(["tr-sys"]);
    expect(exported.customTranslations).toHaveLength(1);
    expect(exported.customTranslations[0].code).toBe("MINHA");
  });

  it("purges user reading data in foreign-key safe order without deleting user row", async () => {
    const mocks = createMocks();
    const useCase = new UserPrivacyUseCase(
      mocks.userRepo,
      mocks.logRepo,
      mocks.enrollmentRepo,
      mocks.planRepo,
      mocks.bibleRepo,
    );

    const summary = await useCase.purgeUserData("user-1");
    expect(summary).toEqual({
      deletedLogs: 5,
      deletedEnrollments: 2,
      deletedPlans: 1,
      deletedCustomTranslations: 1,
    });
    expect(mocks.calls).toEqual([
      "log.deleteByUserId",
      "enrollment.deleteByUserId",
      "user.updateProfile",
      "bible.deleteFavoritesByUser",
      "plan.deleteByOwner",
      "bible.deleteCustomTranslationsByOwner",
    ]);
  });

  it("deletes user account after purging all user data", async () => {
    const mocks = createMocks();
    const useCase = new UserPrivacyUseCase(
      mocks.userRepo,
      mocks.logRepo,
      mocks.enrollmentRepo,
      mocks.planRepo,
      mocks.bibleRepo,
    );

    await useCase.deleteUserAccount("user-1");
    expect(mocks.calls).toEqual([
      "log.deleteByUserId",
      "enrollment.deleteByUserId",
      "user.updateProfile",
      "bible.deleteFavoritesByUser",
      "plan.deleteByOwner",
      "bible.deleteCustomTranslationsByOwner",
      "user.deleteById",
    ]);
  });
});
