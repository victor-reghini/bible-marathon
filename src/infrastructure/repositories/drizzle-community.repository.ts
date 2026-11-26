import { and, asc, desc, eq, inArray, or } from "drizzle-orm";
import type { Community, CommunityMember } from "@/domain/entities/community";
import type {
  CommunityPlanLinkRow,
  CommunityPostRow,
  CommunityRepository,
} from "@/domain/repositories/community.repository";
import { getDb } from "../database/db";
import {
  communities,
  communityMembers,
  communityPlans,
  communityPostLikes,
  communityPosts,
} from "../database/schema";

const COMMUNITY_COLUMNS = {
  id: communities.id,
  organizerId: communities.organizerId,
  name: communities.name,
  description: communities.description,
  isPublic: communities.isPublic,
  inviteCode: communities.inviteCode,
  createdAt: communities.createdAt,
  updatedAt: communities.updatedAt,
};

export class DrizzleCommunityRepository implements CommunityRepository {
  async findById(id: string): Promise<Community | null> {
    const db = getDb();
    const rows = await db
      .select(COMMUNITY_COLUMNS)
      .from(communities)
      .where(eq(communities.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async findByInviteCode(inviteCode: string): Promise<Community | null> {
    const db = getDb();
    const rows = await db
      .select(COMMUNITY_COLUMNS)
      .from(communities)
      .where(eq(communities.inviteCode, inviteCode.trim().toUpperCase()))
      .limit(1);
    return rows[0] ?? null;
  }

  async findPublicOrMemberCommunities(userId: string | null): Promise<Community[]> {
    const db = getDb();
    if (!userId) {
      return db
        .select(COMMUNITY_COLUMNS)
        .from(communities)
        .where(eq(communities.isPublic, true))
        .orderBy(desc(communities.createdAt));
    }

    const memberRows = await db
      .select({ communityId: communityMembers.communityId })
      .from(communityMembers)
      .where(eq(communityMembers.userId, userId));
    const memberIds = memberRows.map((m) => m.communityId);

    const condition =
      memberIds.length > 0
        ? or(
            eq(communities.isPublic, true),
            eq(communities.organizerId, userId),
            inArray(communities.id, memberIds),
          )
        : or(eq(communities.isPublic, true), eq(communities.organizerId, userId));

    return db
      .select(COMMUNITY_COLUMNS)
      .from(communities)
      .where(condition)
      .orderBy(desc(communities.createdAt));
  }

  async findByOrganizer(organizerId: string): Promise<Community[]> {
    const db = getDb();
    return db
      .select(COMMUNITY_COLUMNS)
      .from(communities)
      .where(eq(communities.organizerId, organizerId))
      .orderBy(desc(communities.createdAt));
  }

  async create(input: {
    organizerId: string;
    name: string;
    description: string;
    isPublic: boolean;
    inviteCode: string;
  }): Promise<Community> {
    const db = getDb();
    const [row] = await db
      .insert(communities)
      .values({
        organizerId: input.organizerId,
        name: input.name,
        description: input.description,
        isPublic: input.isPublic,
        inviteCode: input.inviteCode.toUpperCase(),
      })
      .returning(COMMUNITY_COLUMNS);
    return row;
  }

  async update(
    id: string,
    input: {
      name?: string;
      description?: string;
      isPublic?: boolean;
      inviteCode?: string;
    },
  ): Promise<Community> {
    const db = getDb();
    const patch: Partial<typeof communities.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = input.description;
    if (input.isPublic !== undefined) patch.isPublic = input.isPublic;
    if (input.inviteCode !== undefined) {
      patch.inviteCode = input.inviteCode.toUpperCase();
    }
    const [row] = await db
      .update(communities)
      .set(patch)
      .where(eq(communities.id, id))
      .returning(COMMUNITY_COLUMNS);
    return row;
  }

  async delete(id: string): Promise<void> {
    const db = getDb();
    await db.delete(communities).where(eq(communities.id, id));
  }

  async findMembers(communityId: string): Promise<CommunityMember[]> {
    const db = getDb();
    return db
      .select({
        communityId: communityMembers.communityId,
        userId: communityMembers.userId,
        joinedAt: communityMembers.joinedAt,
      })
      .from(communityMembers)
      .where(eq(communityMembers.communityId, communityId))
      .orderBy(asc(communityMembers.joinedAt));
  }

  async isMember(communityId: string, userId: string): Promise<boolean> {
    const db = getDb();
    const rows = await db
      .select({ userId: communityMembers.userId })
      .from(communityMembers)
      .where(
        and(
          eq(communityMembers.communityId, communityId),
          eq(communityMembers.userId, userId),
        ),
      )
      .limit(1);
    return rows.length > 0;
  }

  async addMember(communityId: string, userId: string): Promise<void> {
    const db = getDb();
    await db
      .insert(communityMembers)
      .values({ communityId, userId })
      .onConflictDoNothing();
  }

  async removeMember(communityId: string, userId: string): Promise<void> {
    const db = getDb();
    await db
      .delete(communityMembers)
      .where(
        and(
          eq(communityMembers.communityId, communityId),
          eq(communityMembers.userId, userId),
        ),
      );
  }

  async removeUserFromAllCommunities(userId: string): Promise<void> {
    const db = getDb();
    await db.delete(communityMembers).where(eq(communityMembers.userId, userId));
  }

  async findPosts(communityId: string): Promise<CommunityPostRow[]> {
    const db = getDb();
    return db
      .select({
        id: communityPosts.id,
        communityId: communityPosts.communityId,
        authorId: communityPosts.authorId,
        title: communityPosts.title,
        content: communityPosts.content,
        createdAt: communityPosts.createdAt,
      })
      .from(communityPosts)
      .where(eq(communityPosts.communityId, communityId))
      .orderBy(desc(communityPosts.createdAt));
  }

  async findPostById(postId: string): Promise<CommunityPostRow | null> {
    const db = getDb();
    const rows = await db
      .select({
        id: communityPosts.id,
        communityId: communityPosts.communityId,
        authorId: communityPosts.authorId,
        title: communityPosts.title,
        content: communityPosts.content,
        createdAt: communityPosts.createdAt,
      })
      .from(communityPosts)
      .where(eq(communityPosts.id, postId))
      .limit(1);
    return rows[0] ?? null;
  }

  async createPost(input: {
    communityId: string;
    authorId: string;
    title: string;
    content: string;
  }): Promise<CommunityPostRow> {
    const db = getDb();
    const [row] = await db
      .insert(communityPosts)
      .values(input)
      .returning({
        id: communityPosts.id,
        communityId: communityPosts.communityId,
        authorId: communityPosts.authorId,
        title: communityPosts.title,
        content: communityPosts.content,
        createdAt: communityPosts.createdAt,
      });
    return row;
  }

  async deletePost(postId: string): Promise<void> {
    const db = getDb();
    await db.delete(communityPosts).where(eq(communityPosts.id, postId));
  }

  async findPostLikes(
    postIds: string[],
  ): Promise<Array<{ postId: string; userId: string }>> {
    if (postIds.length === 0) return [];
    const db = getDb();
    return db
      .select({
        postId: communityPostLikes.postId,
        userId: communityPostLikes.userId,
      })
      .from(communityPostLikes)
      .where(inArray(communityPostLikes.postId, postIds));
  }

  async togglePostLike(postId: string, userId: string): Promise<{ liked: boolean }> {
    const db = getDb();
    const existing = await db
      .select({ postId: communityPostLikes.postId })
      .from(communityPostLikes)
      .where(
        and(
          eq(communityPostLikes.postId, postId),
          eq(communityPostLikes.userId, userId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .delete(communityPostLikes)
        .where(
          and(
            eq(communityPostLikes.postId, postId),
            eq(communityPostLikes.userId, userId),
          ),
        );
      return { liked: false };
    }

    await db
      .insert(communityPostLikes)
      .values({ postId, userId })
      .onConflictDoNothing();
    return { liked: true };
  }

  async findSharedPlans(communityId: string): Promise<CommunityPlanLinkRow[]> {
    const db = getDb();
    return db
      .select({
        id: communityPlans.id,
        communityId: communityPlans.communityId,
        planId: communityPlans.planId,
        sharedByUserId: communityPlans.sharedByUserId,
        sharedAt: communityPlans.sharedAt,
      })
      .from(communityPlans)
      .where(eq(communityPlans.communityId, communityId))
      .orderBy(desc(communityPlans.sharedAt));
  }

  async sharePlan(input: {
    communityId: string;
    planId: string;
    sharedByUserId: string;
  }): Promise<CommunityPlanLinkRow> {
    const db = getDb();
    await db
      .insert(communityPlans)
      .values(input)
      .onConflictDoNothing();

    const rows = await db
      .select({
        id: communityPlans.id,
        communityId: communityPlans.communityId,
        planId: communityPlans.planId,
        sharedByUserId: communityPlans.sharedByUserId,
        sharedAt: communityPlans.sharedAt,
      })
      .from(communityPlans)
      .where(
        and(
          eq(communityPlans.communityId, input.communityId),
          eq(communityPlans.planId, input.planId),
        ),
      )
      .limit(1);
    return rows[0];
  }

  async unsharePlan(communityId: string, planId: string): Promise<void> {
    const db = getDb();
    await db
      .delete(communityPlans)
      .where(
        and(
          eq(communityPlans.communityId, communityId),
          eq(communityPlans.planId, planId),
        ),
      );
  }
}
