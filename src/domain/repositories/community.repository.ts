import type { Community, CommunityMember } from "../entities/community";

export interface CommunityPostRow {
  id: string;
  communityId: string;
  authorId: string;
  title: string;
  content: string;
  createdAt: Date;
}

export interface CommunityPlanLinkRow {
  id: string;
  communityId: string;
  planId: string;
  sharedByUserId: string;
  sharedAt: Date;
}

export interface CommunityRepository {
  findById(id: string): Promise<Community | null>;
  findByInviteCode(inviteCode: string): Promise<Community | null>;
  findPublicOrMemberCommunities(userId: string | null): Promise<Community[]>;
  findByOrganizer(organizerId: string): Promise<Community[]>;
  create(input: {
    organizerId: string;
    name: string;
    description: string;
    isPublic: boolean;
    inviteCode: string;
  }): Promise<Community>;
  update(
    id: string,
    input: {
      name?: string;
      description?: string;
      isPublic?: boolean;
      inviteCode?: string;
    },
  ): Promise<Community>;
  delete(id: string): Promise<void>;

  findMembers(communityId: string): Promise<CommunityMember[]>;
  isMember(communityId: string, userId: string): Promise<boolean>;
  addMember(communityId: string, userId: string): Promise<void>;
  removeMember(communityId: string, userId: string): Promise<void>;
  removeUserFromAllCommunities(userId: string): Promise<void>;

  findPosts(communityId: string): Promise<CommunityPostRow[]>;
  findPostById(postId: string): Promise<CommunityPostRow | null>;
  createPost(input: {
    communityId: string;
    authorId: string;
    title: string;
    content: string;
  }): Promise<CommunityPostRow>;
  deletePost(postId: string): Promise<void>;

  findPostLikes(postIds: string[]): Promise<Array<{ postId: string; userId: string }>>;
  togglePostLike(postId: string, userId: string): Promise<{ liked: boolean }>;

  findSharedPlans(communityId: string): Promise<CommunityPlanLinkRow[]>;
  sharePlan(input: {
    communityId: string;
    planId: string;
    sharedByUserId: string;
  }): Promise<CommunityPlanLinkRow>;
  unsharePlan(communityId: string, planId: string): Promise<void>;
}
