import { CreatePlanUseCase } from "@/application/use-cases/create-plan.use-case";
import { GetDashboardUseCase } from "@/application/use-cases/get-dashboard.use-case";
import { GetReadingHistoryUseCase } from "@/application/use-cases/get-reading-history.use-case";
import { LogReadingUseCase } from "@/application/use-cases/log-reading.use-case";
import { ManageAdminRolesUseCase } from "@/application/use-cases/manage-admin-roles.use-case";
import { ManageCommunitiesUseCase } from "@/application/use-cases/manage-communities.use-case";
import { ManageEnrollmentsUseCase } from "@/application/use-cases/manage-enrollments.use-case";
import { ManagePlansUseCase } from "@/application/use-cases/manage-plans.use-case";
import { ManageTranslationsUseCase } from "@/application/use-cases/manage-translations.use-case";
import { SyncUserUseCase } from "@/application/use-cases/sync-user.use-case";
import { UserPrivacyUseCase } from "@/application/use-cases/user-privacy.use-case";
import { DrizzleBibleRepository } from "@/infrastructure/repositories/drizzle-bible.repository";
import { DrizzleCommunityRepository } from "@/infrastructure/repositories/drizzle-community.repository";
import { DrizzleEnrollmentRepository } from "@/infrastructure/repositories/drizzle-enrollment.repository";
import { DrizzleReadingLogRepository } from "@/infrastructure/repositories/drizzle-reading-log.repository";
import { DrizzleReadingPlanRepository } from "@/infrastructure/repositories/drizzle-reading-plan.repository";
import { DrizzleUserRepository } from "@/infrastructure/repositories/drizzle-user.repository";

const userRepo = new DrizzleUserRepository();
const bibleRepo = new DrizzleBibleRepository();
const planRepo = new DrizzleReadingPlanRepository();
const enrollmentRepo = new DrizzleEnrollmentRepository();
const readingLogRepo = new DrizzleReadingLogRepository();
const communityRepo = new DrizzleCommunityRepository();

export const container = {
  bibleRepo,
  userRepo,
  planRepo,
  enrollmentRepo,
  readingLogRepo,
  communityRepo,
  syncUserUseCase: new SyncUserUseCase(userRepo, bibleRepo),
  userPrivacyUseCase: new UserPrivacyUseCase(
    userRepo,
    readingLogRepo,
    enrollmentRepo,
    planRepo,
    bibleRepo,
    communityRepo,
  ),
  createPlanUseCase: new CreatePlanUseCase(planRepo, bibleRepo, enrollmentRepo),
  managePlansUseCase: new ManagePlansUseCase(planRepo),
  manageEnrollmentsUseCase: new ManageEnrollmentsUseCase(
    enrollmentRepo,
    planRepo,
    bibleRepo,
    readingLogRepo,
  ),
  logReadingUseCase: new LogReadingUseCase(
    readingLogRepo,
    enrollmentRepo,
    planRepo,
    bibleRepo,
  ),
  getDashboardUseCase: new GetDashboardUseCase(
    enrollmentRepo,
    planRepo,
    readingLogRepo,
    bibleRepo,
  ),
  getReadingHistoryUseCase: new GetReadingHistoryUseCase(
    readingLogRepo,
    bibleRepo,
    enrollmentRepo,
    planRepo,
  ),
  manageTranslationsUseCase: new ManageTranslationsUseCase(bibleRepo),
  manageAdminRolesUseCase: new ManageAdminRolesUseCase(userRepo),
  manageCommunitiesUseCase: new ManageCommunitiesUseCase(
    communityRepo,
    userRepo,
    planRepo,
    enrollmentRepo,
    readingLogRepo,
  ),
};
