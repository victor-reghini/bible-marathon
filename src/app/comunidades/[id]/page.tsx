"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Copy, Globe, Heart, Lock, RefreshCw } from "lucide-react";
import type { BibleTranslation } from "@/domain/entities/bible";
import type { CommunityMetrics } from "@/domain/entities/community";
import type { ReadingPlan } from "@/domain/entities/reading-plan";
import { paginateArray } from "@/domain/value-objects/pagination";
import type { CommunityDetailDto } from "@/application/use-cases/manage-communities.use-case";
import { AppShell } from "@/presentation/components/app-shell";
import { EnrollModal } from "@/presentation/components/plan-modals";
import {
  EmptyPaperState,
  ErrorBanner,
  LoadingPaper,
  PaginationControls,
  ProgressBar,
} from "@/presentation/components/ui-primitives";
import { useAuth } from "@/presentation/context/auth-context";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch, getTodayClientIso } from "@/presentation/lib/api-client";

export default function CommunityDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const { t } = useI18n();

  const communityId = params.id;
  const [tab, setTab] = useState<"posts" | "plans" | "metrics">("posts");
  const [postsPage, setPostsPage] = useState(1);
  const [plansPage, setPlansPage] = useState(1);
  const [metricsPlansPage, setMetricsPlansPage] = useState(1);
  const [metricsMembersPage, setMetricsMembersPage] = useState(1);
  const [updatingVisibility, setUpdatingVisibility] = useState(false);
  const [detail, setDetail] = useState<CommunityDetailDto | null>(null);
  const [metrics, setMetrics] = useState<CommunityMetrics | null>(null);
  const [availablePlans, setAvailablePlans] = useState<ReadingPlan[]>([]);
  const [translations, setTranslations] = useState<BibleTranslation[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Post creation form (organizer only)
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [publishingPost, setPublishingPost] = useState(false);

  // Share plan form (organizer only)
  const [sharePlanId, setSharePlanId] = useState("");
  const [sharingPlan, setSharingPlan] = useState(false);

  // Enroll modal for members
  const [enrollTarget, setEnrollTarget] = useState<{
    id: string;
    title: string;
    isDated: boolean;
  } | null>(null);

  const loadCommunity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [commRes, trRes] = await Promise.all([
        apiFetch<CommunityDetailDto>(`/api/communities/${communityId}`, {
          requireAuth: false,
        }),
        apiFetch<{
          translations: BibleTranslation[];
          favoriteIds: string[];
        }>("/api/translations", { requireAuth: false }),
      ]);
      setDetail(commRes);
      setTranslations(trRes.translations);
      setFavoriteIds(trRes.favoriteIds ?? []);

      if (commRes.isOrganizer && user) {
        const today = getTodayClientIso();
        const [metricsRes, plansRes] = await Promise.all([
          apiFetch<{ metrics: CommunityMetrics }>(
            `/api/communities/${communityId}/metrics?today=${today}`,
          ),
          apiFetch<{ myPlans: ReadingPlan[]; publicPlans: ReadingPlan[] }>(
            "/api/plans",
          ),
        ]);
        setMetrics(metricsRes.metrics);
        const combined = [...plansRes.myPlans, ...plansRes.publicPlans].filter(
          (p, idx, arr) => arr.findIndex((x) => x.id === p.id) === idx,
        );
        setAvailablePlans(combined);
        if (!sharePlanId && combined.length > 0) {
          setSharePlanId(combined[0].id);
        }
      } else {
        setMetrics(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar comunidade.");
    } finally {
      setLoading(false);
    }
  }, [communityId, user, sharePlanId]);

  useEffect(() => {
    if (!authLoading) {
      loadCommunity();
    }
  }, [authLoading, loadCommunity]);

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    setPublishingPost(true);
    setError(null);
    try {
      await apiFetch(`/api/communities/${communityId}/posts`, {
        method: "POST",
        body: JSON.stringify({
          title: postTitle.trim(),
          content: postContent.trim(),
        }),
      });
      setPostTitle("");
      setPostContent("");
      setFeedback(t.communitiesPage.publishPost);
      await loadCommunity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao publicar.");
    } finally {
      setPublishingPost(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm(`${t.common.delete}?`)) return;
    try {
      await apiFetch(`/api/communities/${communityId}/posts/${postId}`, {
        method: "DELETE",
      });
      await loadCommunity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir publicação.");
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!user) {
      router.push("/login");
      return;
    }
    try {
      await apiFetch(`/api/communities/${communityId}/posts/${postId}/like`, {
        method: "POST",
      });
      await loadCommunity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao curtir publicação.");
    }
  };

  const handleSharePlan = async (e: FormEvent) => {
    e.preventDefault();
    if (!sharePlanId) return;
    setSharingPlan(true);
    setError(null);
    try {
      await apiFetch(`/api/communities/${communityId}/plans`, {
        method: "POST",
        body: JSON.stringify({ planId: sharePlanId }),
      });
      setFeedback(t.communitiesPage.sharePlan);
      await loadCommunity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao compartilhar plano.");
    } finally {
      setSharingPlan(false);
    }
  };

  const handleUnsharePlan = async (planId: string) => {
    try {
      await apiFetch(`/api/communities/${communityId}/plans/${planId}`, {
        method: "DELETE",
      });
      await loadCommunity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover plano.");
    }
  };

  const handleJoinOrLeave = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (!detail) return;
    try {
      await apiFetch(`/api/communities/${communityId}/join`, {
        method: detail.isMember ? "DELETE" : "POST",
      });
      await loadCommunity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar participação.");
    }
  };

  const handleDeleteCommunity = async () => {
    if (!window.confirm(`${t.common.delete}?`)) return;
    try {
      await apiFetch(`/api/communities/${communityId}`, { method: "DELETE" });
      router.push("/comunidades");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir comunidade.");
    }
  };

  const handleToggleVisibility = async () => {
    if (!detail) return;
    setUpdatingVisibility(true);
    setError(null);
    try {
      const nextPublic = !detail.community.isPublic;
      await apiFetch(`/api/communities/${communityId}`, {
        method: "PATCH",
        body: JSON.stringify({ isPublic: nextPublic }),
      });
      setFeedback(
        nextPublic
          ? t.communitiesPage.publicLabel
          : t.communitiesPage.privateLabel,
      );
      await loadCommunity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao alterar visibilidade.");
    } finally {
      setUpdatingVisibility(false);
    }
  };

  const handleRegenerateInviteCode = async () => {
    if (!window.confirm(t.communitiesPage.regenerateCodeConfirm)) return;
    setUpdatingVisibility(true);
    setError(null);
    try {
      await apiFetch(`/api/communities/${communityId}`, {
        method: "PATCH",
        body: JSON.stringify({ regenerateInviteCode: true }),
      });
      setFeedback(t.communitiesPage.regenerateCode);
      await loadCommunity();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao gerar novo código.");
    } finally {
      setUpdatingVisibility(false);
    }
  };

  const handleCopyInviteCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setFeedback(t.communitiesPage.inviteCodeCopied);
    } catch {
      // Clipboard API unavailable
    }
  };

  const pagedPosts = useMemo(
    () => paginateArray(detail?.posts ?? [], postsPage, 10),
    [detail?.posts, postsPage],
  );
  const pagedSharedPlans = useMemo(
    () => paginateArray(detail?.sharedPlans ?? [], plansPage, 10),
    [detail?.sharedPlans, plansPage],
  );
  const pagedMetricsPlans = useMemo(
    () => paginateArray(metrics?.perPlanMetrics ?? [], metricsPlansPage, 6),
    [metrics?.perPlanMetrics, metricsPlansPage],
  );
  const pagedMetricsMembers = useMemo(
    () => paginateArray(metrics?.memberSummaries ?? [], metricsMembersPage, 15),
    [metrics?.memberSummaries, metricsMembersPage],
  );

  return (
    <AppShell
      title={detail?.community.name ?? t.communitiesPage.title}
      subtitle={
        detail
          ? `${t.adminPage.roleOrganizer}: ${detail.organizerName} | ${detail.membersCount} ${t.communitiesPage.membersCount}`
          : undefined
      }
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/comunidades"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold text-[#2A231C]"
          >
            {t.common.back}
          </Link>
          {detail && !detail.isOrganizer && (
            <button
              type="button"
              onClick={handleJoinOrLeave}
              className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
                detail.isMember
                  ? "border border-[#C6938E] bg-[#F6E3E1] text-[#6B2520]"
                  : "bg-[#3E5C45] text-[#FAF7EE]"
              }`}
            >
              {detail.isMember
                ? t.communitiesPage.leaveCommunity
                : t.communitiesPage.joinButton}
            </button>
          )}
          {detail?.isOrganizer && (
            <button
              type="button"
              onClick={handleDeleteCommunity}
              className="min-h-[44px] rounded-lg border border-[#C6938E] bg-[#F6E3E1] px-4 text-sm font-semibold text-[#6B2520]"
            >
              {t.common.delete}
            </button>
          )}
        </div>
      }
    >
      {loading || authLoading ? (
        <LoadingPaper />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadCommunity} />
      ) : !detail ? null : (
        <div className="space-y-6">
          {feedback && (
            <div
              role="status"
              className="rounded-xl border border-[#3E5C45] bg-[#E3ECE4] p-3.5 text-sm font-semibold text-[#2B4330]"
            >
              {feedback}
            </div>
          )}

          {/* Community Overview Bar */}
          <section className="space-y-3 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {detail.community.isPublic ? (
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#B7CEBC] bg-[#E3ECE4] px-2.5 py-1 text-xs font-semibold text-[#2B4330]">
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.communitiesPage.publicLabel}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#DFB99E] bg-[#F5E6DB] px-2.5 py-1 text-xs font-semibold text-[#7D411D]">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.communitiesPage.privateLabel}</span>
                  </span>
                )}
                <span className="text-xs text-[#5C5145]">
                  {t.communitiesPage.memberLikeHint}
                </span>
              </div>

              {detail.isOrganizer && (
                <button
                  type="button"
                  disabled={updatingVisibility}
                  onClick={handleToggleVisibility}
                  className="min-h-[40px] rounded-lg border border-[#6E4F3A] bg-[#EFE9DA] px-3 text-xs font-semibold text-[#6E4F3A] hover:bg-[#E2D9C5] disabled:opacity-50"
                >
                  {detail.community.isPublic
                    ? t.communitiesPage.makePrivate
                    : t.communitiesPage.makePublic}
                </button>
              )}
            </div>

            {detail.community.description && (
              <p className="text-sm text-[#5C5145]">{detail.community.description}</p>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-[#E6DEC9] pt-2.5 text-xs text-[#5C5145]">
              {detail.community.inviteCode ? (
                <>
                  <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2.5 py-1.5 font-semibold text-[#2A231C]">
                    {t.communitiesPage.inviteCodeLabel}: {detail.community.inviteCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyInviteCode(detail.community.inviteCode)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-xs font-semibold text-[#2A231C] hover:bg-[#EFE9DA]"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.communitiesPage.copyInviteCode}</span>
                  </button>
                  {detail.isOrganizer && (
                    <button
                      type="button"
                      disabled={updatingVisibility}
                      onClick={handleRegenerateInviteCode}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-xs font-semibold text-[#2A231C] hover:bg-[#EFE9DA] disabled:opacity-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.communitiesPage.regenerateCode}</span>
                    </button>
                  )}
                </>
              ) : (
                <span>{t.communitiesPage.privateCodeOrganizerOnly}</span>
              )}
            </div>
          </section>

          {/* Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-[#D8CEB8] pb-3">
            <button
              type="button"
              onClick={() => setTab("posts")}
              className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
                tab === "posts"
                  ? "bg-[#3E5C45] text-[#FAF7EE]"
                  : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
              }`}
            >
              {t.communitiesPage.postsTab} ({detail.posts.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("plans")}
              className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
                tab === "plans"
                  ? "bg-[#3E5C45] text-[#FAF7EE]"
                  : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
              }`}
            >
              {t.communitiesPage.plansTab} ({detail.sharedPlans.length})
            </button>
            {detail.isOrganizer && (
              <button
                type="button"
                onClick={() => setTab("metrics")}
                className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
                  tab === "metrics"
                    ? "bg-[#6E4F3A] text-[#FAF7EE]"
                    : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
                }`}
              >
                {t.communitiesPage.metricsTab}
              </button>
            )}
          </div>

          {/* Posts Tab */}
          {tab === "posts" && (
            <div className="space-y-4">
              {detail.isOrganizer && (
                <form
                  onSubmit={handleCreatePost}
                  className="space-y-3 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5"
                >
                  <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                    {t.communitiesPage.newPost}
                  </h2>
                  <input
                    type="text"
                    required
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder={t.communitiesPage.postTitle}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
                  />
                  <textarea
                    rows={3}
                    required
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder={t.communitiesPage.postContent}
                    className="w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] p-3 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={publishingPost}
                    className="min-h-[44px] rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE]"
                  >
                    {publishingPost ? t.common.saving : t.communitiesPage.publishPost}
                  </button>
                </form>
              )}

              {detail.posts.length === 0 ? (
                <EmptyPaperState
                  title={t.communitiesPage.noPosts}
                  description={t.communitiesPage.memberLikeHint}
                />
              ) : (
                <div className="space-y-3">
                  {pagedPosts.items.map((post) => (
                    <article
                      key={post.id}
                      className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                            {post.title}
                          </h3>
                          <p className="text-xs text-[#5C5145]">
                            {post.authorName} |{" "}
                            {new Date(post.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        {detail.isOrganizer && (
                          <button
                            type="button"
                            onClick={() => handleDeletePost(post.id)}
                            className="min-h-[40px] rounded-lg border border-[#C6938E] bg-[#F6E3E1] px-3 text-xs font-semibold text-[#6B2520]"
                          >
                            {t.common.delete}
                          </button>
                        )}
                      </div>

                      <p className="whitespace-pre-line text-sm leading-relaxed text-[#2A231C]">
                        {post.content}
                      </p>

                      <div className="border-t border-[#E6DEC9] pt-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleLike(post.id)}
                          disabled={!detail.isMember && !detail.isOrganizer}
                          className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 text-xs font-semibold transition-colors disabled:opacity-50 ${
                            post.likedByMe
                              ? "border-[#3E5C45] bg-[#E3ECE4] text-[#2B4330]"
                              : "border-[#BFB297] bg-[#EFE9DA] text-[#2A231C]"
                          }`}
                        >
                          <Heart
                            className={`h-4 w-4 ${post.likedByMe ? "fill-[#3E5C45]" : ""}`}
                            aria-hidden="true"
                          />
                          <span>
                            {post.likedByMe
                              ? t.communitiesPage.liked
                              : t.communitiesPage.like}{" "}
                            ({post.likesCount})
                          </span>
                        </button>
                      </div>
                    </article>
                  ))}
                  <PaginationControls
                    page={pagedPosts.pagination.page}
                    totalPages={pagedPosts.pagination.totalPages}
                    totalItems={pagedPosts.pagination.totalItems}
                    pageSize={pagedPosts.pagination.pageSize}
                    onPageChange={setPostsPage}
                  />
                </div>
              )}
            </div>
          )}

          {/* Shared Plans Tab */}
          {tab === "plans" && (
            <div className="space-y-4">
              {detail.isOrganizer && (
                <form
                  onSubmit={handleSharePlan}
                  className="flex flex-col gap-3 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-4 sm:flex-row sm:items-end"
                >
                  <div className="flex-1">
                    <label className="mb-1 block text-xs font-semibold text-[#5C5145]">
                      {t.communitiesPage.selectPlanToShare}
                    </label>
                    <select
                      value={sharePlanId}
                      onChange={(e) => setSharePlanId(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
                    >
                      {availablePlans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.totalItems} {t.common.steps})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={sharingPlan || !sharePlanId}
                    className="min-h-[44px] shrink-0 rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE] disabled:opacity-50"
                  >
                    {sharingPlan ? t.common.saving : t.communitiesPage.sharePlan}
                  </button>
                </form>
              )}

              {detail.sharedPlans.length === 0 ? (
                <EmptyPaperState
                  title={t.communitiesPage.noSharedPlans}
                  description={t.communitiesPage.memberLikeHint}
                />
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    {pagedSharedPlans.items.map((sp) => (
                    <article
                      key={sp.id}
                      className="flex flex-col justify-between rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5"
                    >
                      <div>
                        <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#6E4F3A]">
                          <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5">
                            {t.planModes?.[sp.planMode] ?? sp.planMode}
                          </span>
                          <span>
                            {sp.isDated && sp.totalDays
                              ? `${sp.totalDays} ${t.common.days}`
                              : t.statuses.flexible}
                          </span>
                          <span>
                            {sp.totalItems} {t.common.steps}
                          </span>
                        </div>
                        <h3 className="mt-2 font-serif-editorial text-lg font-semibold text-[#2A231C]">
                          {sp.planTitle}
                        </h3>
                        {sp.planDescription && (
                          <p className="mt-1 text-sm text-[#5C5145]">{sp.planDescription}</p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E6DEC9] pt-3">
                        {sp.myEnrollmentId ? (
                          <Link
                            href={`/planos/${sp.planId}?enrollment=${sp.myEnrollmentId}`}
                            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-4 text-xs font-semibold text-[#FAF7EE]"
                          >
                            {t.plansPage.openTracking}
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (!user) {
                                router.push("/login");
                                return;
                              }
                              setEnrollTarget({
                                id: sp.planId,
                                title: sp.planTitle,
                                isDated: sp.isDated,
                              });
                            }}
                            className="min-h-[44px] rounded-lg bg-[#3E5C45] px-4 text-xs font-semibold text-[#FAF7EE]"
                          >
                            {t.plansPage.startPlan}
                          </button>
                        )}
                        <Link
                          href={`/planos/${sp.planId}`}
                          className="inline-flex min-h-[44px] items-center rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-3.5 text-xs font-semibold text-[#2A231C]"
                        >
                          {t.dashboard.viewSteps}
                        </Link>
                        {detail.isOrganizer && (
                          <button
                            type="button"
                            onClick={() => handleUnsharePlan(sp.planId)}
                            className="min-h-[44px] rounded-lg border border-[#C6938E] bg-[#F6E3E1] px-3 text-xs font-semibold text-[#6B2520]"
                          >
                            {t.common.delete}
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                  </div>
                  <PaginationControls
                    page={pagedSharedPlans.pagination.page}
                    totalPages={pagedSharedPlans.pagination.totalPages}
                    totalItems={pagedSharedPlans.pagination.totalItems}
                    pageSize={pagedSharedPlans.pagination.pageSize}
                    onPageChange={setPlansPage}
                  />
                </div>
              )}
            </div>
          )}

          {/* Organizer Follower Metrics Tab */}
          {tab === "metrics" && detail.isOrganizer && metrics && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <div className="rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-4">
                  <p className="text-xs font-semibold text-[#5C5145]">
                    {t.communitiesPage.metricsPunctuality}
                  </p>
                  <p className="mt-1 font-serif-editorial text-2xl font-semibold text-[#3E5C45] tabular-nums">
                    {metrics.onTimePercentage}%
                  </p>
                </div>
                <div className="rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-4">
                  <p className="text-xs font-semibold text-[#5C5145]">
                    {t.communitiesPage.metricsDelay}
                  </p>
                  <p className="mt-1 font-serif-editorial text-2xl font-semibold text-[#9A562B] tabular-nums">
                    {metrics.delayedPercentage}%
                  </p>
                </div>
                <div className="rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-4">
                  <p className="text-xs font-semibold text-[#5C5145]">
                    {t.communitiesPage.metricsPerseverance}
                  </p>
                  <p className="mt-1 font-serif-editorial text-2xl font-semibold text-[#2A231C] tabular-nums">
                    {metrics.perseverancePercentage}%
                  </p>
                </div>
                <div className="rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-4">
                  <p className="text-xs font-semibold text-[#5C5145]">
                    {t.communitiesPage.metricsCompletion}
                  </p>
                  <p className="mt-1 font-serif-editorial text-2xl font-semibold text-[#6E4F3A] tabular-nums">
                    {metrics.planCompletionRate}%
                  </p>
                </div>
                <div className="rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-4">
                  <p className="text-xs font-semibold text-[#5C5145]">
                    {t.communitiesPage.metricsStreakAvg}
                  </p>
                  <p className="mt-1 font-serif-editorial text-2xl font-semibold text-[#2A231C] tabular-nums">
                    {metrics.averageStreakDays}d
                  </p>
                </div>
              </div>

              {/* Per-plan Breakdown */}
              {metrics.perPlanMetrics.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                    {t.communitiesPage.plansTab}
                  </h2>
                  <div className="grid gap-3 md:grid-cols-2">
                    {pagedMetricsPlans.items.map((pm) => (
                      <div
                        key={pm.planId}
                        className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold text-[#2A231C]">{pm.planTitle}</h3>
                          <span className="text-xs font-semibold text-[#3E5C45] tabular-nums">
                            {pm.completionRate}%
                          </span>
                        </div>
                        <ProgressBar percentage={pm.completionRate} />
                        <p className="text-xs text-[#5C5145] tabular-nums">
                          {pm.participantsCount} {t.communitiesPage.membersCount} |{" "}
                          {pm.completedCount}{" "}
                          {(t.statuses?.completed ?? "Concluído").toLowerCase()} |{" "}
                          {t.communitiesPage.metricsPunctuality}: {pm.onTimePercentage}% |{" "}
                          {t.communitiesPage.metricsDelay}: {pm.delayedPercentage}%
                        </p>
                      </div>
                    ))}
                  </div>
                  <PaginationControls
                    page={pagedMetricsPlans.pagination.page}
                    totalPages={pagedMetricsPlans.pagination.totalPages}
                    totalItems={pagedMetricsPlans.pagination.totalItems}
                    pageSize={pagedMetricsPlans.pagination.pageSize}
                    onPageChange={setMetricsPlansPage}
                  />
                </section>
              )}

              {/* Member Progress Table */}
              <section className="space-y-3">
                <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                  {t.communitiesPage.followerTable}
                </h2>
                <div className="overflow-x-auto rounded-xl border border-[#D8CEB8] bg-[#FAF7EE]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#D8CEB8] bg-[#EFE9DA] text-xs uppercase text-[#5C5145]">
                      <tr>
                        <th className="px-4 py-3">{t.communitiesPage.participantCol}</th>
                        <th className="px-4 py-3">{t.communitiesPage.progressCol}</th>
                        <th className="px-4 py-3">{t.communitiesPage.streakCol}</th>
                        <th className="px-4 py-3">{t.communitiesPage.statusCol}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6DEC9]">
                      {pagedMetricsMembers.items.map((m) => (
                        <tr key={m.userId}>
                          <td className="px-4 py-3 font-semibold text-[#2A231C]">
                            {m.displayName}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {m.averageProgressPercent}% ({m.completedPlansCount}{" "}
                            {(t.statuses?.completed ?? "Concluído").toLowerCase()})
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            {m.currentStreakDays} {t.common.days}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5 text-xs font-semibold text-[#2A231C]">
                              {m.status === "no_plan"
                                ? "-"
                                : (t.statuses?.[m.status] ?? m.status)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <PaginationControls
                  page={pagedMetricsMembers.pagination.page}
                  totalPages={pagedMetricsMembers.pagination.totalPages}
                  totalItems={pagedMetricsMembers.pagination.totalItems}
                  pageSize={pagedMetricsMembers.pagination.pageSize}
                  onPageChange={setMetricsMembersPage}
                />
              </section>
            </div>
          )}
        </div>
      )}

      <EnrollModal
        open={Boolean(enrollTarget)}
        plan={enrollTarget}
        translations={translations}
        favoriteIds={favoriteIds}
        defaultTranslationId={profile?.defaultTranslationId}
        onClose={() => setEnrollTarget(null)}
        onSuccess={(enrollmentId) => {
          const pid = enrollTarget?.id;
          setEnrollTarget(null);
          if (pid) {
            router.push(`/planos/${pid}?enrollment=${enrollmentId}`);
          } else {
            loadCommunity();
          }
        }}
      />
    </AppShell>
  );
}
