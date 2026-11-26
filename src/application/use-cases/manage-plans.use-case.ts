import type { ReadingPlan, ReadingPlanWithItems } from "@/domain/entities/reading-plan";
import { DomainError } from "@/domain/errors/domain-error";
import type { ReadingPlanRepository } from "@/domain/repositories/reading-plan.repository";

export interface ReadingPlanWithSharingInfo extends ReadingPlan {
  communitySharesCount: number;
  otherEnrollmentsCount: number;
  isShared: boolean;
}

export class ManagePlansUseCase {
  constructor(private readonly planRepo: ReadingPlanRepository) {}

  async listPublicPlans(): Promise<ReadingPlan[]> {
    return this.planRepo.findPublicPlans();
  }

  async listUserPlans(userId: string): Promise<{
    myPlans: ReadingPlanWithSharingInfo[];
    publicPlans: ReadingPlan[];
  }> {
    const [ownedPlans, publicPlans] = await Promise.all([
      this.planRepo.findByOwner(userId),
      this.planRepo.findPublicPlans(),
    ]);

    const myPlans = await Promise.all(
      ownedPlans.map(async (plan) => {
        const [communitySharesCount, otherEnrollmentsCount] = await Promise.all([
          this.planRepo.countCommunityShares(plan.id),
          this.planRepo.countExternalEnrollments(plan.id, userId),
        ]);
        return {
          ...plan,
          communitySharesCount,
          otherEnrollmentsCount,
          isShared:
            plan.isPublic || communitySharesCount > 0 || otherEnrollmentsCount > 0,
        };
      }),
    );

    return { myPlans, publicPlans };
  }

  async getPlanDetail(
    planId: string,
    requesterUserId?: string | null,
  ): Promise<
    ReadingPlanWithItems & {
      sharingInfo?: {
        communitySharesCount: number;
        otherEnrollmentsCount: number;
        isShared: boolean;
      };
    }
  > {
    const result = await this.planRepo.findByIdWithItems(planId);
    if (!result) {
      throw new DomainError("Plano de leitura não encontrado.", "NOT_FOUND");
    }
    const communitySharesCount = await this.planRepo.countCommunityShares(planId);

    // Allow access if public, owned by requester, or shared in a community
    if (
      !result.plan.isPublic &&
      communitySharesCount === 0 &&
      result.plan.ownerId !== requesterUserId
    ) {
      throw new DomainError(
        "Você não tem permissão para visualizar este plano privado.",
        "FORBIDDEN",
      );
    }

    if (requesterUserId && result.plan.ownerId === requesterUserId) {
      const otherEnrollmentsCount = await this.planRepo.countExternalEnrollments(
        planId,
        requesterUserId,
      );
      return {
        ...result,
        sharingInfo: {
          communitySharesCount,
          otherEnrollmentsCount,
          isShared:
            result.plan.isPublic ||
            communitySharesCount > 0 ||
            otherEnrollmentsCount > 0,
        },
      };
    }

    return result;
  }

  async updatePlan(
    planId: string,
    userId: string,
    input: { title?: string; description?: string; isPublic?: boolean },
  ): Promise<ReadingPlan> {
    const plan = await this.planRepo.findById(planId);
    if (!plan) {
      throw new DomainError("Plano de leitura não encontrado.", "NOT_FOUND");
    }
    if (plan.ownerId !== userId) {
      throw new DomainError(
        "Apenas o criador pode editar este plano.",
        "FORBIDDEN",
      );
    }
    return this.planRepo.update(planId, input);
  }

  async deletePlan(planId: string, userId: string): Promise<void> {
    const plan = await this.planRepo.findById(planId);
    if (!plan) {
      throw new DomainError("Plano de leitura não encontrado.", "NOT_FOUND");
    }
    if (plan.ownerId !== userId) {
      throw new DomainError(
        "Apenas o criador pode excluir este plano.",
        "FORBIDDEN",
      );
    }
    await this.planRepo.delete(planId);
  }

  async clonePlan(planId: string, userId: string): Promise<ReadingPlanWithItems> {
    const source = await this.planRepo.findByIdWithItems(planId);
    if (!source) {
      throw new DomainError("Plano de origem não encontrado.", "NOT_FOUND");
    }
    const communitySharesCount = await this.planRepo.countCommunityShares(planId);
    if (
      !source.plan.isPublic &&
      communitySharesCount === 0 &&
      source.plan.ownerId !== userId
    ) {
      throw new DomainError(
        "Não é possível duplicar um plano privado de outro usuário.",
        "FORBIDDEN",
      );
    }

    return this.planRepo.create({
      ownerId: userId,
      title: `${source.plan.title} (Cópia)`,
      description: source.plan.description,
      mode: source.plan.mode,
      canonScope: source.plan.canonScope,
      isPublic: false,
      isSystem: false,
      isDated: source.plan.isDated,
      totalDays: source.plan.totalDays,
      items: source.items.map((item) => ({
        orderIndex: item.orderIndex,
        dayNumber: item.dayNumber,
        bookId: item.bookId,
        chapterStart: item.chapterStart,
        chapterEnd: item.chapterEnd,
        verseStart: item.verseStart,
        verseEnd: item.verseEnd,
        label: item.label,
      })),
    });
  }
}
