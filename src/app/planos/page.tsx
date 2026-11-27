"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { BibleTranslation } from "@/domain/entities/bible";
import type { ReadingPlan } from "@/domain/entities/reading-plan";
import type { DashboardMetrics, PlanProgressSummary } from "@/domain/value-objects/metrics";
import { paginateArray } from "@/domain/value-objects/pagination";
import type { ReadingPlanWithSharingInfo } from "@/application/use-cases/manage-plans.use-case";
import { AppShell } from "@/presentation/components/app-shell";
import { EnrollModal } from "@/presentation/components/plan-modals";
import {
  EmptyPaperState,
  ErrorBanner,
  LoadingPaper,
  ModalDialog,
  PaginationControls,
  ProgressBar,
} from "@/presentation/components/ui-primitives";
import { useAuth } from "@/presentation/context/auth-context";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch, getTodayClientIso } from "@/presentation/lib/api-client";

type PlansTab = "active" | "mine" | "public" | "completed";

export default function PlansPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const { t, formatDate } = useI18n();

  const [tab, setTab] = useState<PlansTab>("active");
  const [page, setPage] = useState(1);
  const switchTab = (nextTab: PlansTab) => {
    setTab(nextTab);
    setPage(1);
  };
  const [myPlans, setMyPlans] = useState<ReadingPlanWithSharingInfo[]>([]);
  const [publicPlans, setPublicPlans] = useState<ReadingPlan[]>([]);
  const [enrollments, setEnrollments] = useState<PlanProgressSummary[]>([]);
  const [translations, setTranslations] = useState<BibleTranslation[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [enrollTarget, setEnrollTarget] = useState<ReadingPlan | null>(null);

  // Leave plan modal
  const [leaveTarget, setLeaveTarget] = useState<PlanProgressSummary | null>(null);
  const [leaving, setLeaving] = useState(false);

  // Delete shared plan confirmation modal
  const [deleteSharedTarget, setDeleteSharedTarget] =
    useState<ReadingPlanWithSharingInfo | null>(null);
  const [deletingPlan, setDeletingPlan] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const trRes = await apiFetch<{
        translations: BibleTranslation[];
        favoriteIds: string[];
      }>("/api/translations", { requireAuth: false });
      setTranslations(trRes.translations);
      setFavoriteIds(trRes.favoriteIds ?? []);

      if (user) {
        const today = getTodayClientIso();
        const [plansRes, dashRes] = await Promise.all([
          apiFetch<{
            myPlans: ReadingPlanWithSharingInfo[];
            publicPlans: ReadingPlan[];
          }>("/api/plans"),
          apiFetch<{ dashboard: DashboardMetrics }>(`/api/dashboard?today=${today}`),
        ]);
        setMyPlans(plansRes.myPlans);
        setPublicPlans(plansRes.publicPlans);
        setEnrollments(dashRes.dashboard.planSummaries);
      } else {
        const pubRes = await apiFetch<{ plans: ReadingPlan[] }>("/api/plans/public", {
          requireAuth: false,
        });
        setPublicPlans(pubRes.plans);
        setTab("public");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar planos.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      loadData();
    }
  }, [authLoading, loadData]);

  const handleTogglePublic = async (plan: ReadingPlan) => {
    setError(null);
    try {
      await apiFetch(`/api/plans/${plan.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPublic: !plan.isPublic }),
      });
      setFeedback(
        !plan.isPublic
          ? `${plan.title}: ${t.plansPage.publicBadge}`
          : `${plan.title}: ${t.plansPage.privateBadge}`,
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao alterar visibilidade.");
    }
  };

  const handleClonePlan = async (plan: ReadingPlan) => {
    if (!user) {
      router.push("/login");
      return;
    }
    setError(null);
    try {
      const res = await apiFetch<{ plan: ReadingPlan }>(`/api/plans/${plan.id}/clone`, {
        method: "POST",
      });
      setFeedback(res.plan.title);
      setTab("mine");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao copiar plano.");
    }
  };

  const executeDeletePlan = async (plan: ReadingPlan) => {
    setError(null);
    setDeletingPlan(true);
    try {
      await apiFetch(`/api/plans/${plan.id}`, { method: "DELETE" });
      setDeleteSharedTarget(null);
      setFeedback(`"${plan.title}" ${(t.common?.delete ?? "Excluir").toLowerCase()}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir plano.");
    } finally {
      setDeletingPlan(false);
    }
  };

  const handleDeletePlanClick = async (plan: ReadingPlanWithSharingInfo) => {
    if (plan.isShared) {
      // Shared plans require explicit modal confirmation
      setDeleteSharedTarget(plan);
      return;
    }
    // Non-shared plans can be removed directly with a quick confirmation
    if (!window.confirm(`${t.plansPage.deleteSimpleConfirm} (${plan.title})`)) {
      return;
    }
    await executeDeletePlan(plan);
  };

  const handleLeaveEnrollment = async () => {
    if (!leaveTarget) return;
    setLeaving(true);
    setError(null);
    try {
      await apiFetch(`/api/enrollments/${leaveTarget.enrollmentId}`, {
        method: "DELETE",
      });
      setFeedback(`${t.plansPage.leavePlan}: ${leaveTarget.planTitle}`);
      setLeaveTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao sair do plano.");
    } finally {
      setLeaving(false);
    }
  };

  const activeEnrollments = enrollments.filter(
    (e) => e.status === "active" && e.forecast.scheduleStatus !== "completed",
  );
  const completedEnrollments = enrollments.filter(
    (e) => e.status === "completed" || e.forecast.scheduleStatus === "completed",
  );

  return (
    <AppShell
      title={t.plansPage.title}
      subtitle={t.plansPage.subtitle}
      actions={
        <Link
          href="/planos/novo"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-4 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37]"
        >
          {t.plansPage.createPlan}
        </Link>
      }
    >
      {error && <ErrorBanner message={error} onRetry={loadData} />}

      {feedback && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-[#3E5C45] bg-[#E3ECE4] p-3.5 text-sm font-semibold text-[#2B4330]"
        >
          {feedback}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-[#D8CEB8] pb-3">
        {user && (
          <>
            <button
              type="button"
              onClick={() => switchTab("active")}
              className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
                tab === "active"
                  ? "bg-[#3E5C45] text-[#FAF7EE]"
                  : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
              }`}
            >
              {t.plansPage.tabActive} ({activeEnrollments.length})
            </button>
            <button
              type="button"
              onClick={() => switchTab("mine")}
              className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
                tab === "mine"
                  ? "bg-[#3E5C45] text-[#FAF7EE]"
                  : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
              }`}
            >
              {t.plansPage.tabMine} ({myPlans.length})
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => switchTab("public")}
          className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
            tab === "public"
              ? "bg-[#3E5C45] text-[#FAF7EE]"
              : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
          }`}
        >
          {t.plansPage.tabPublic} ({publicPlans.length})
        </button>
        {user && (
          <button
            type="button"
            onClick={() => switchTab("completed")}
            className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
              tab === "completed"
                ? "bg-[#6E4F3A] text-[#FAF7EE]"
                : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
            }`}
          >
            {t.plansPage.tabCompleted} ({completedEnrollments.length})
          </button>
        )}
      </div>

      {loading || authLoading ? (
        <LoadingPaper />
      ) : tab === "active" || tab === "completed" ? (
        (() => {
          const list = tab === "active" ? activeEnrollments : completedEnrollments;
          if (list.length === 0) {
            return (
              <EmptyPaperState
                title={t.dashboard.noPlansTitle}
                description={t.dashboard.noPlansDesc}
                action={
                  <button
                    type="button"
                    onClick={() => switchTab("public")}
                    className="min-h-[44px] rounded-lg bg-[#3E5C45] px-4 text-sm font-semibold text-[#FAF7EE]"
                  >
                    {t.dashboard.explorePlans}
                  </button>
                }
              />
            );
          }

          const paged = paginateArray(list, page, 10);
          return (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {paged.items.map((enr) => (
                <article
                  key={enr.enrollmentId}
                  className="flex flex-col justify-between rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                          {enr.planTitle}
                        </h2>
                        <p className="text-xs text-[#5C5145]">
                          {enr.translationCode} | {formatDate(enr.startDate)}
                        </p>
                      </div>
                      <span className="font-serif-editorial text-base font-semibold text-[#3E5C45] tabular-nums">
                        {enr.forecast.percentComplete}%
                      </span>
                    </div>
                    <ProgressBar percentage={enr.forecast.percentComplete} />
                    <p className="text-xs text-[#5C5145]">
                      {t.dashboard.completionForecast}:{" "}
                      <span className="font-semibold text-[#2A231C]">
                        {formatDate(enr.forecast.projectedEndDate)}
                      </span>{" "}
                      ({enr.forecast.completedItemsCount}/{enr.forecast.totalItemsCount}{" "}
                      {t.common.steps})
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DEC9] pt-3">
                    <Link
                      href={`/planos/${enr.planId}?enrollment=${enr.enrollmentId}`}
                      className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#3E5C45] hover:underline"
                    >
                      {t.plansPage.openTracking}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setLeaveTarget(enr)}
                      className="min-h-[44px] rounded-lg border border-[#C6938E] bg-[#F6E3E1] px-3 text-xs font-semibold text-[#6B2520]"
                    >
                      {t.plansPage.leavePlan}
                    </button>
                  </div>
                </article>
                ))}
              </div>
              <PaginationControls
                page={paged.pagination.page}
                totalPages={paged.pagination.totalPages}
                totalItems={paged.pagination.totalItems}
                pageSize={paged.pagination.pageSize}
                onPageChange={(next) => {
                  setPage(next);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </div>
          );
        })()
      ) : (
        (() => {
          const list: Array<ReadingPlan | ReadingPlanWithSharingInfo> =
            tab === "mine" ? myPlans : publicPlans;
          if (list.length === 0) {
            return (
              <EmptyPaperState
                title={t.dashboard.noPlansTitle}
                description={t.dashboard.noPlansDesc}
                action={
                  <Link
                    href="/planos/novo"
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-4 text-sm font-semibold text-[#FAF7EE]"
                  >
                    {t.plansPage.createPlan}
                  </Link>
                }
              />
            );
          }

          const paged = paginateArray(list, page, 10);
          return (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {paged.items.map((plan) => {
                const isOwner = Boolean(user && plan.ownerId === user.uid);
                const sharingPlan = "isShared" in plan ? plan : null;
                return (
                  <article
                    key={plan.id}
                    className="flex flex-col justify-between rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5 text-[#6E4F3A]">
                          {t.planModes?.[plan.mode] ?? plan.mode}
                        </span>
                        <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5 text-[#5C5145]">
                          {plan.isDated && plan.totalDays
                            ? `${plan.totalDays} ${t.common.days}`
                            : t.statuses.flexible}
                        </span>
                        <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5 text-[#5C5145]">
                          {plan.totalItems} {t.common.steps}
                        </span>
                        {plan.isPublic ? (
                          <span className="rounded border border-[#B7CEBC] bg-[#E3ECE4] px-2 py-0.5 text-[#2B4330]">
                            {t.plansPage.publicBadge}
                          </span>
                        ) : (
                          <span className="rounded border border-[#D8CEB8] bg-[#ECE3D8] px-2 py-0.5 text-[#5C5145]">
                            {t.plansPage.privateBadge}
                          </span>
                        )}
                        {sharingPlan &&
                          (sharingPlan.communitySharesCount > 0 ||
                            sharingPlan.otherEnrollmentsCount > 0) && (
                            <span className="rounded border border-[#DFB99E] bg-[#F5E6DB] px-2 py-0.5 text-[#7D411D]">
                              {t.plansPage.sharedBadge}
                            </span>
                          )}
                      </div>

                      <h2 className="mt-2.5 font-serif-editorial text-lg font-semibold text-[#2A231C]">
                        <Link href={`/planos/${plan.id}`} className="hover:underline">
                          {plan.title}
                        </Link>
                      </h2>
                      {plan.description && (
                        <p className="mt-1 text-sm text-[#5C5145]">{plan.description}</p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E6DEC9] pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            router.push("/login");
                            return;
                          }
                          setEnrollTarget(plan);
                        }}
                        className="min-h-[44px] rounded-lg bg-[#3E5C45] px-3.5 text-xs font-semibold text-[#FAF7EE] hover:bg-[#314A37]"
                      >
                        {t.plansPage.startPlan}
                      </button>

                      <Link
                        href={`/planos/${plan.id}`}
                        className="inline-flex min-h-[44px] items-center rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-3.5 text-xs font-semibold text-[#2A231C] hover:bg-[#E2D9C5]"
                      >
                        {t.dashboard.viewSteps}
                      </Link>

                      {!isOwner && (
                        <button
                          type="button"
                          onClick={() => handleClonePlan(plan)}
                          className="min-h-[44px] rounded-lg border border-[#6E4F3A] bg-[#FAF7EE] px-3.5 text-xs font-semibold text-[#6E4F3A] hover:bg-[#ECE3D8]"
                        >
                          {t.plansPage.copyToMe}
                        </button>
                      )}

                      {isOwner && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleTogglePublic(plan)}
                            className="min-h-[44px] rounded-lg border border-[#6E4F3A] bg-[#FAF7EE] px-3 text-xs font-semibold text-[#6E4F3A] hover:bg-[#ECE3D8]"
                          >
                            {plan.isPublic ? t.plansPage.makePrivate : t.plansPage.makePublic}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeletePlanClick(
                                sharingPlan ?? {
                                  ...plan,
                                  communitySharesCount: 0,
                                  otherEnrollmentsCount: 0,
                                  isShared: plan.isPublic,
                                },
                              )
                            }
                            className="min-h-[44px] rounded-lg border border-[#C6938E] bg-[#F6E3E1] px-3 text-xs font-semibold text-[#6B2520]"
                          >
                            {t.common.delete}
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
                })}
              </div>
              <PaginationControls
                page={paged.pagination.page}
                totalPages={paged.pagination.totalPages}
                totalItems={paged.pagination.totalItems}
                pageSize={paged.pagination.pageSize}
                onPageChange={(next) => {
                  setPage(next);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </div>
          );
        })()
      )}

      <EnrollModal
        open={Boolean(enrollTarget)}
        plan={enrollTarget}
        translations={translations}
        favoriteIds={favoriteIds}
        defaultTranslationId={profile?.defaultTranslationId}
        onClose={() => setEnrollTarget(null)}
        onSuccess={(enrollmentId) => {
          const planId = enrollTarget?.id;
          setEnrollTarget(null);
          if (planId) {
            router.push(`/planos/${planId}?enrollment=${enrollmentId}`);
          } else {
            loadData();
          }
        }}
      />

      {/* Leave Plan Modal */}
      <ModalDialog
        open={Boolean(leaveTarget)}
        title={t.plansPage.leavePlanTitle}
        onClose={() => setLeaveTarget(null)}
      >
        {leaveTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[#5C5145]">
              <strong className="text-[#2A231C]">{leaveTarget.planTitle}</strong>:{" "}
              {t.plansPage.leavePlanDesc}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLeaveTarget(null)}
                className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={leaving}
                onClick={handleLeaveEnrollment}
                className="min-h-[44px] rounded-lg bg-[#8E3B36] px-5 text-sm font-semibold text-[#FAF7EE] disabled:opacity-60"
              >
                {leaving ? t.common.saving : t.plansPage.leavePlan}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Delete Shared Plan Confirmation Modal */}
      <ModalDialog
        open={Boolean(deleteSharedTarget)}
        title={t.plansPage.deleteSharedTitle}
        onClose={() => setDeleteSharedTarget(null)}
      >
        {deleteSharedTarget && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#DFB99E] bg-[#F5E6DB] p-3 text-sm text-[#7D411D]">
              <p className="font-semibold">{deleteSharedTarget.title}</p>
              <p className="mt-1">{t.plansPage.deleteSharedWarning}</p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteSharedTarget(null)}
                className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={deletingPlan}
                onClick={() => executeDeletePlan(deleteSharedTarget)}
                className="min-h-[44px] rounded-lg bg-[#8E3B36] px-5 text-sm font-semibold text-[#FAF7EE] disabled:opacity-60"
              >
                {deletingPlan ? t.common.saving : t.common.confirm}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </AppShell>
  );
}
