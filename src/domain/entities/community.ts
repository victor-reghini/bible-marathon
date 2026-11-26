export interface Community {
  id: string;
  organizerId: string;
  name: string;
  description: string;
  isPublic: boolean;
  inviteCode: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommunitySummary extends Community {
  organizerName: string;
  membersCount: number;
  plansCount: number;
  postsCount: number;
  isMember: boolean;
  isOrganizer: boolean;
}

export interface CommunityMember {
  communityId: string;
  userId: string;
  joinedAt: Date;
}

export interface CommunityPostItem {
  id: string;
  communityId: string;
  authorId: string;
  authorName: string;
  title: string;
  content: string;
  likesCount: number;
  likedByMe: boolean;
  createdAt: Date;
}

export interface CommunityPlanItem {
  id: string;
  communityId: string;
  planId: string;
  sharedByUserId: string;
  sharedAt: Date;
  planTitle: string;
  planDescription: string;
  planMode: "by_books" | "by_chapters" | "interleaved";
  isDated: boolean;
  totalDays: number | null;
  totalItems: number;
  myEnrollmentId: string | null;
}

export interface CommunityPlanMetric {
  planId: string;
  planTitle: string;
  participantsCount: number;
  completedCount: number;
  completionRate: number;
  onTimePercentage: number;
  delayedPercentage: number;
}

export interface CommunityMemberMetric {
  userId: string;
  displayName: string;
  joinedAt: Date;
  activePlansCount: number;
  completedPlansCount: number;
  averageProgressPercent: number;
  currentStreakDays: number;
  perseverantLast7Days: boolean;
  status: "on_track" | "ahead" | "behind" | "completed" | "no_plan";
}

export interface CommunityMetrics {
  totalMembers: number;
  participatingMembers: number;
  totalEnrollmentsCount: number;
  completedEnrollmentsCount: number;
  delayedPercentage: number;
  onTimePercentage: number;
  perseverancePercentage: number;
  averageStreakDays: number;
  planCompletionRate: number;
  perPlanMetrics: CommunityPlanMetric[];
  memberSummaries: CommunityMemberMetric[];
}
