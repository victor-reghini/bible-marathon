import type { BibleTranslation } from "@/domain/entities/bible";
import type { PlanEnrollment } from "@/domain/entities/enrollment";
import type { ReadingLog } from "@/domain/entities/reading-log";
import type { ReadingPlanWithItems } from "@/domain/entities/reading-plan";
import type { UserProfile } from "@/domain/entities/user";
import { DomainError } from "@/domain/errors/domain-error";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import type { CommunityRepository } from "@/domain/repositories/community.repository";
import type { EnrollmentRepository } from "@/domain/repositories/enrollment.repository";
import type { ReadingLogRepository } from "@/domain/repositories/reading-log.repository";
import type { ReadingPlanRepository } from "@/domain/repositories/reading-plan.repository";
import type { UserRepository } from "@/domain/repositories/user.repository";

export const CURRENT_LEGAL_VERSION = "2026-11-26";

export interface PurgeUserDataSummary {
  deletedLogs: number;
  deletedEnrollments: number;
  deletedPlans: number;
  deletedCustomTranslations: number;
}

export interface UserDataExport {
  exportedAt: string;
  legalVersion: string;
  profile: UserProfile | null;
  favoriteTranslationIds: string[];
  customTranslations: BibleTranslation[];
  createdPlans: ReadingPlanWithItems[];
  enrollments: PlanEnrollment[];
  readingLogs: ReadingLog[];
}

export class UserPrivacyUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly logRepo: ReadingLogRepository,
    private readonly enrollmentRepo: EnrollmentRepository,
    private readonly planRepo: ReadingPlanRepository,
    private readonly bibleRepo: BibleRepository,
    private readonly communityRepo?: CommunityRepository,
  ) {}

  async exportUserData(userId: string): Promise<UserDataExport> {
    const [
      profile,
      allTranslations,
      favoriteTranslationIds,
      ownedPlans,
      enrollments,
      readingLogs,
    ] = await Promise.all([
      this.userRepo.findById(userId),
      this.bibleRepo.findAllTranslationsForUser(userId),
      this.bibleRepo.findFavoriteTranslationIds(userId),
      this.planRepo.findByOwner(userId),
      this.enrollmentRepo.findByUserId(userId),
      this.logRepo.findByUserId(userId),
    ]);

    const customTranslations = allTranslations.filter(
      (t) => t.isCustom && t.ownerId === userId,
    );

    const createdPlans = (
      await Promise.all(ownedPlans.map((p) => this.planRepo.findByIdWithItems(p.id)))
    ).filter((p): p is ReadingPlanWithItems => p !== null);

    return {
      exportedAt: new Date().toISOString(),
      legalVersion: CURRENT_LEGAL_VERSION,
      profile,
      favoriteTranslationIds,
      customTranslations,
      createdPlans,
      enrollments,
      readingLogs,
    };
  }

  async purgeUserData(userId: string): Promise<PurgeUserDataSummary> {
    const existing = await this.userRepo.findById(userId);
    if (!existing) {
      throw new DomainError("Conta de usuário não encontrada.", "NOT_FOUND");
    }

    // Order respects foreign key constraints before deleting parent entities
    const deletedLogs = await this.logRepo.deleteByUserId(userId);
    const deletedEnrollments = await this.enrollmentRepo.deleteByUserId(userId);
    await this.userRepo.updateProfile(userId, { defaultTranslationId: null });
    await this.bibleRepo.deleteFavoritesByUser(userId);
    if (this.communityRepo) {
      await this.communityRepo.removeUserFromAllCommunities(userId);
    }
    const deletedPlans = await this.planRepo.deleteByOwner(userId);
    const deletedCustomTranslations =
      await this.bibleRepo.deleteCustomTranslationsByOwner(userId);

    return {
      deletedLogs,
      deletedEnrollments,
      deletedPlans,
      deletedCustomTranslations,
    };
  }

  async deleteUserAccount(userId: string): Promise<PurgeUserDataSummary> {
    const existing = await this.userRepo.findById(userId);
    if (!existing) {
      return {
        deletedLogs: 0,
        deletedEnrollments: 0,
        deletedPlans: 0,
        deletedCustomTranslations: 0,
      };
    }

    const summary = await this.purgeUserData(userId);
    await this.userRepo.deleteById(userId);
    return summary;
  }
}
