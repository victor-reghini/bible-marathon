import crypto from "node:crypto";
import type {
  Community,
  CommunityMetrics,
  CommunityPlanItem,
  CommunityPostItem,
  CommunitySummary,
} from "@/domain/entities/community";
import type { ReadingLog } from "@/domain/entities/reading-log";
import type { PlanItem } from "@/domain/entities/reading-plan";
import { ADMIN_EMAIL } from "@/domain/entities/user";
import { DomainError } from "@/domain/errors/domain-error";
import type { CommunityRepository } from "@/domain/repositories/community.repository";
import type { EnrollmentRepository } from "@/domain/repositories/enrollment.repository";
import type { ReadingLogRepository } from "@/domain/repositories/reading-log.repository";
import type { ReadingPlanRepository } from "@/domain/repositories/reading-plan.repository";
import type { UserRepository } from "@/domain/repositories/user.repository";
import { CommunityMetricsService } from "@/domain/services/community-metrics.service";
import { getTodayIsoLocal } from "@/domain/value-objects/date-utils";

export interface CommunityDetailDto {
  community: Community;
  organizerName: string;
  membersCount: number;
  isMember: boolean;
  isOrganizer: boolean;
  posts: CommunityPostItem[];
  sharedPlans: CommunityPlanItem[];
}

export class ManageCommunitiesUseCase {
  constructor(
    private readonly communityRepo: CommunityRepository,
    private readonly userRepo: UserRepository,
    private readonly planRepo: ReadingPlanRepository,
    private readonly enrollmentRepo: EnrollmentRepository,
    private readonly logRepo: ReadingLogRepository,
    private readonly metricsService = new CommunityMetricsService(),
  ) {}

  private generateInviteCode(): string {
    return crypto.randomBytes(4).toString("hex").toUpperCase();
  }

  private async assertOrganizerOrAdmin(userId: string): Promise<void> {
    const user = await this.userRepo.findById(userId);
    if (
      !user ||
      (user.role !== "organizer" &&
        user.role !== "admin" &&
        user.email.toLowerCase() !== ADMIN_EMAIL)
    ) {
      throw new DomainError(
        "Apenas usuários organizadores podem criar comunidades.",
        "FORBIDDEN",
      );
    }
  }

  private async assertCommunityOrganizer(
    communityId: string,
    userId: string,
  ): Promise<Community> {
    const community = await this.communityRepo.findById(communityId);
    if (!community) {
      throw new DomainError("Comunidade não encontrada.", "NOT_FOUND");
    }
    if (community.organizerId !== userId) {
      throw new DomainError(
        "Apenas o organizador responsável pela comunidade pode executar esta ação.",
        "FORBIDDEN",
      );
    }
    return community;
  }

  async createCommunity(
    userId: string,
    input: { name: string; description: string; isPublic: boolean },
  ): Promise<Community> {
    await this.assertOrganizerOrAdmin(userId);
    const community = await this.communityRepo.create({
      organizerId: userId,
      name: input.name.trim(),
      description: input.description.trim(),
      isPublic: input.isPublic,
      inviteCode: this.generateInviteCode(),
    });
    await this.communityRepo.addMember(community.id, userId);
    return community;
  }

  async listCommunities(userId: string | null): Promise<CommunitySummary[]> {
    const list = await this.communityRepo.findPublicOrMemberCommunities(userId);

    const organizerIds = Array.from(new Set(list.map((c) => c.organizerId)));
    const organizers = await this.userRepo.findByIds(organizerIds);
    const orgNameMap = new Map(organizers.map((o) => [o.id, o.displayName]));

    return Promise.all(
      list.map(async (c) => {
        const [members, posts, sharedPlans] = await Promise.all([
          this.communityRepo.findMembers(c.id),
          this.communityRepo.findPosts(c.id),
          this.communityRepo.findSharedPlans(c.id),
        ]);
        const isMember = userId
          ? members.some((m) => m.userId === userId)
          : false;
        const isOrganizer = Boolean(userId && c.organizerId === userId);
        return {
          ...c,
          inviteCode: c.isPublic || isOrganizer ? c.inviteCode : "",
          organizerName: orgNameMap.get(c.organizerId) ?? "Organizador",
          membersCount: members.length,
          postsCount: posts.length,
          plansCount: sharedPlans.length,
          isMember,
          isOrganizer,
        };
      }),
    );
  }

  async getCommunityDetail(
    communityId: string,
    userId: string | null,
  ): Promise<CommunityDetailDto> {
    const community = await this.communityRepo.findById(communityId);
    if (!community) {
      throw new DomainError("Comunidade não encontrada.", "NOT_FOUND");
    }

    const isOrganizer = Boolean(userId && community.organizerId === userId);
    const isMember = userId
      ? await this.communityRepo.isMember(communityId, userId)
      : false;

    if (!community.isPublic && !isMember && !isOrganizer) {
      throw new DomainError(
        "Esta comunidade é privada. Entre com um código de convite.",
        "FORBIDDEN",
      );
    }

    const [members, postsRows, sharedLinks, organizer, userEnrollments] =
      await Promise.all([
        this.communityRepo.findMembers(communityId),
        this.communityRepo.findPosts(communityId),
        this.communityRepo.findSharedPlans(communityId),
        this.userRepo.findById(community.organizerId),
        userId ? this.enrollmentRepo.findByUserId(userId) : Promise.resolve([]),
      ]);

    const likes = await this.communityRepo.findPostLikes(postsRows.map((p) => p.id));
    const likesByPost = new Map<string, Set<string>>();
    for (const like of likes) {
      let set = likesByPost.get(like.postId);
      if (!set) {
        set = new Set<string>();
        likesByPost.set(like.postId, set);
      }
      set.add(like.userId);
    }

    const authorIds = Array.from(new Set(postsRows.map((p) => p.authorId)));
    const authors = await this.userRepo.findByIds(authorIds);
    const authorNameMap = new Map(authors.map((a) => [a.id, a.displayName]));

    const posts: CommunityPostItem[] = postsRows.map((p) => {
      const likers = likesByPost.get(p.id);
      return {
        ...p,
        authorName: authorNameMap.get(p.authorId) ?? organizer?.displayName ?? "Organizador",
        likesCount: likers?.size ?? 0,
        likedByMe: Boolean(userId && likers?.has(userId)),
      };
    });

    const plans = await this.planRepo.findByIds(sharedLinks.map((s) => s.planId));
    const planMap = new Map(plans.map((p) => [p.id, p]));
    const enrollmentByPlan = new Map(
      userEnrollments.map((e) => [e.planId, e.id]),
    );

    const sharedPlans: CommunityPlanItem[] = [];
    for (const link of sharedLinks) {
      const plan = planMap.get(link.planId);
      if (!plan) continue;
      sharedPlans.push({
        ...link,
        planTitle: plan.title,
        planDescription: plan.description,
        planMode: plan.mode,
        isDated: plan.isDated,
        totalDays: plan.totalDays,
        totalItems: plan.totalItems,
        myEnrollmentId: enrollmentByPlan.get(plan.id) ?? null,
      });
    }

    return {
      community: {
        ...community,
        inviteCode: community.isPublic || isOrganizer ? community.inviteCode : "",
      },
      organizerName: organizer?.displayName ?? "Organizador",
      membersCount: members.length,
      isMember,
      isOrganizer,
      posts,
      sharedPlans,
    };
  }

  async joinCommunity(communityId: string, userId: string): Promise<void> {
    const community = await this.communityRepo.findById(communityId);
    if (!community) {
      throw new DomainError("Comunidade não encontrada.", "NOT_FOUND");
    }
    if (!community.isPublic && community.organizerId !== userId) {
      throw new DomainError(
        "Comunidade privada. Utilize o código de convite para participar.",
        "FORBIDDEN",
      );
    }
    await this.communityRepo.addMember(communityId, userId);
  }

  async joinByInviteCode(inviteCode: string, userId: string): Promise<Community> {
    const community = await this.communityRepo.findByInviteCode(inviteCode);
    if (!community) {
      throw new DomainError("Código de convite inválido.", "NOT_FOUND");
    }
    await this.communityRepo.addMember(community.id, userId);
    return community;
  }

  async leaveCommunity(communityId: string, userId: string): Promise<void> {
    const community = await this.communityRepo.findById(communityId);
    if (!community) {
      throw new DomainError("Comunidade não encontrada.", "NOT_FOUND");
    }
    if (community.organizerId === userId) {
      throw new DomainError(
        "O organizador não pode sair da própria comunidade. Você pode excluí-la se desejar.",
        "VALIDATION_ERROR",
      );
    }
    await this.communityRepo.removeMember(communityId, userId);
  }

  async deleteCommunity(communityId: string, userId: string): Promise<void> {
    await this.assertCommunityOrganizer(communityId, userId);
    await this.communityRepo.delete(communityId);
  }

  async updateCommunity(
    communityId: string,
    userId: string,
    input: {
      name?: string;
      description?: string;
      isPublic?: boolean;
      regenerateInviteCode?: boolean;
    },
  ): Promise<Community> {
    await this.assertCommunityOrganizer(communityId, userId);
    return this.communityRepo.update(communityId, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined
        ? { description: input.description.trim() }
        : {}),
      ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}),
      ...(input.regenerateInviteCode
        ? { inviteCode: this.generateInviteCode() }
        : {}),
    });
  }

  async createPost(
    communityId: string,
    userId: string,
    input: { title: string; content: string },
  ): Promise<CommunityPostItem> {
    await this.assertCommunityOrganizer(communityId, userId);
    const author = await this.userRepo.findById(userId);
    const post = await this.communityRepo.createPost({
      communityId,
      authorId: userId,
      title: input.title.trim(),
      content: input.content.trim(),
    });
    return {
      ...post,
      authorName: author?.displayName ?? "Organizador",
      likesCount: 0,
      likedByMe: false,
    };
  }

  async deletePost(
    communityId: string,
    postId: string,
    userId: string,
  ): Promise<void> {
    await this.assertCommunityOrganizer(communityId, userId);
    const post = await this.communityRepo.findPostById(postId);
    if (!post || post.communityId !== communityId) {
      throw new DomainError("Publicação não encontrada.", "NOT_FOUND");
    }
    await this.communityRepo.deletePost(postId);
  }

  async togglePostLike(
    communityId: string,
    postId: string,
    userId: string,
  ): Promise<{ liked: boolean }> {
    const community = await this.communityRepo.findById(communityId);
    if (!community) {
      throw new DomainError("Comunidade não encontrada.", "NOT_FOUND");
    }
    const isMember =
      community.organizerId === userId ||
      (await this.communityRepo.isMember(communityId, userId));
    if (!isMember) {
      throw new DomainError(
        "Entre na comunidade para curtir as publicações.",
        "FORBIDDEN",
      );
    }
    const post = await this.communityRepo.findPostById(postId);
    if (!post || post.communityId !== communityId) {
      throw new DomainError("Publicação não encontrada.", "NOT_FOUND");
    }
    return this.communityRepo.togglePostLike(postId, userId);
  }

  async sharePlan(
    communityId: string,
    userId: string,
    planId: string,
  ): Promise<void> {
    await this.assertCommunityOrganizer(communityId, userId);
    const plan = await this.planRepo.findById(planId);
    if (!plan) {
      throw new DomainError("Plano de leitura não encontrado.", "NOT_FOUND");
    }
    if (!plan.isPublic && plan.ownerId !== userId) {
      throw new DomainError(
        "Você só pode compartilhar planos públicos ou planos criados por você.",
        "FORBIDDEN",
      );
    }
    await this.communityRepo.sharePlan({
      communityId,
      planId,
      sharedByUserId: userId,
    });
  }

  async unsharePlan(
    communityId: string,
    userId: string,
    planId: string,
  ): Promise<void> {
    await this.assertCommunityOrganizer(communityId, userId);
    await this.communityRepo.unsharePlan(communityId, planId);
  }

  async getCommunityMetrics(
    communityId: string,
    userId: string,
    todayIso = getTodayIsoLocal(),
  ): Promise<CommunityMetrics> {
    await this.assertCommunityOrganizer(communityId, userId);

    const [membersRows, sharedLinks] = await Promise.all([
      this.communityRepo.findMembers(communityId),
      this.communityRepo.findSharedPlans(communityId),
    ]);

    const memberUsers = await this.userRepo.findByIds(membersRows.map((m) => m.userId));
    const userMap = new Map(memberUsers.map((u) => [u.id, u]));
    const members = membersRows.map((m) => ({
      ...m,
      displayName: userMap.get(m.userId)?.displayName ?? "Leitor",
    }));

    const sharedPlanIds = sharedLinks.map((s) => s.planId);
    const [sharedPlans, enrollments, memberLogs] = await Promise.all([
      this.planRepo.findByIds(sharedPlanIds),
      this.enrollmentRepo.findByPlanIds(sharedPlanIds),
      this.logRepo.findByUserIds(members.map((m) => m.userId)),
    ]);

    const itemsByPlanId = new Map<string, PlanItem[]>();
    await Promise.all(
      sharedPlans.map(async (p) => {
        const items = await this.planRepo.findItemsByPlanId(p.id);
        itemsByPlanId.set(p.id, items);
      }),
    );

    const logsByUserId = new Map<string, ReadingLog[]>();
    for (const log of memberLogs) {
      let arr = logsByUserId.get(log.userId);
      if (!arr) {
        arr = [];
        logsByUserId.set(log.userId, arr);
      }
      arr.push(log);
    }

    return this.metricsService.calculateCommunityMetrics({
      members,
      sharedPlans,
      enrollments,
      itemsByPlanId,
      logsByUserId,
      todayIso,
    });
  }
}
