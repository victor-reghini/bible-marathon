"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import type { BibleTranslation } from "@/domain/entities/bible";
import type { MoodType } from "@/domain/entities/reading-log";
import type { PlanItem, ReadingPlan } from "@/domain/entities/reading-plan";
import { paginateArray } from "@/domain/value-objects/pagination";
import type { EnrollmentDetailDto } from "@/application/use-cases/manage-enrollments.use-case";
import { AppShell } from "@/presentation/components/app-shell";
import {
  EnrollModal,
  RecalculateModal,
} from "@/presentation/components/plan-modals";
import { TranslationSelect } from "@/presentation/components/translation-select";
import {
  ErrorBanner,
  LoadingPaper,
  ModalDialog,
  MoodSelector,
  PaginationControls,
  ProgressBar,
} from "@/presentation/components/ui-primitives";
import { useAuth } from "@/presentation/context/auth-context";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch, getTodayClientIso } from "@/presentation/lib/api-client";

function PlanDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const { t, formatDate } = useI18n();

  const planId = params.id;
  const enrollmentId = searchParams.get("enrollment");

  const [planDetail, setPlanDetail] = useState<{
    plan: ReadingPlan;
    items: PlanItem[];
    sharingInfo?: {
      communitySharesCount: number;
      otherEnrollmentsCount: number;
      isShared: boolean;
    };
  } | null>(null);
  const [enrollmentDetail, setEnrollmentDetail] =
    useState<EnrollmentDetailDto | null>(null);
  const [translations, setTranslations] = useState<BibleTranslation[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "done">("all");
  const [page, setPage] = useState(1);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showRecalcModal, setShowRecalcModal] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showDeleteSharedModal, setShowDeleteSharedModal] = useState(false);
  const [processingAction, setProcessingAction] = useState(false);

  // Item quick-log modal
  const [logTarget, setLogTarget] = useState<PlanItem | null>(null);
  const [logDate, setLogDate] = useState(getTodayClientIso());
  const [logTranslationId, setLogTranslationId] = useState("");
  const [logMood, setLogMood] = useState<MoodType | null>(null);
  const [logComment, setLogComment] = useState("");
  const [submittingLog, setSubmittingLog] = useState(false);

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

      if (enrollmentId && user) {
        const today = getTodayClientIso();
        const enr = await apiFetch<EnrollmentDetailDto>(
          `/api/enrollments/${enrollmentId}?today=${today}`,
        );
        setEnrollmentDetail(enr);
        setPlanDetail({ plan: enr.plan, items: enr.items });
        setLogTranslationId(enr.translation.id);
      } else {
        const res = await apiFetch<{
          plan: ReadingPlan;
          items: PlanItem[];
          sharingInfo?: {
            communitySharesCount: number;
            otherEnrollmentsCount: number;
            isShared: boolean;
          };
        }>(`/api/plans/${planId}`, { requireAuth: false });
        setPlanDetail(res);
        setEnrollmentDetail(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar detalhes do plano.");
    } finally {
      setLoading(false);
    }
  }, [planId, enrollmentId, user]);

  useEffect(() => {
    if (!authLoading) {
      loadData();
    }
  }, [authLoading, loadData]);

  const handleToggleItem = async (
    item: EnrollmentDetailDto["items"][number],
  ) => {
    if (!enrollmentDetail) return;
    setError(null);
    try {
      if (item.isCompleted && item.log) {
        await apiFetch(`/api/readings/${item.log.id}`, { method: "DELETE" });
        setFeedback(`${item.label}`);
      } else {
        await apiFetch("/api/readings", {
          method: "POST",
          body: JSON.stringify({
            source: "plan",
            enrollmentId: enrollmentDetail.enrollment.id,
            planItemId: item.id,
            translationId: enrollmentDetail.enrollment.translationId,
            readDate: getTodayClientIso(),
            mood: null,
            comment: null,
          }),
        });
        setFeedback(`${item.label}`);
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar etapa.");
    }
  };

  const handleSaveItemWithNotes = async (e: FormEvent) => {
    e.preventDefault();
    if (!logTarget || !enrollmentDetail) return;
    setSubmittingLog(true);
    setError(null);
    try {
      await apiFetch("/api/readings", {
        method: "POST",
        body: JSON.stringify({
          source: "plan",
          enrollmentId: enrollmentDetail.enrollment.id,
          planItemId: logTarget.id,
          translationId: logTranslationId || enrollmentDetail.enrollment.translationId,
          readDate: logDate,
          mood: logMood,
          comment: logComment.trim() || null,
        }),
      });
      setLogTarget(null);
      setLogComment("");
      setLogMood(null);
      setFeedback(`${logTarget.label}`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao registrar etapa.");
    } finally {
      setSubmittingLog(false);
    }
  };

  const handleLeavePlan = async () => {
    if (!enrollmentDetail) return;
    setProcessingAction(true);
    setError(null);
    try {
      await apiFetch(`/api/enrollments/${enrollmentDetail.enrollment.id}`, {
        method: "DELETE",
      });
      router.push("/planos");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao sair do plano.");
      setProcessingAction(false);
    }
  };

  const executeDeletePlan = async () => {
    if (!planDetail) return;
    setProcessingAction(true);
    setError(null);
    try {
      await apiFetch(`/api/plans/${planDetail.plan.id}`, { method: "DELETE" });
      router.push("/planos");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir plano.");
      setProcessingAction(false);
    }
  };

  const handleDeletePlanClick = async () => {
    if (!planDetail) return;
    const isShared = planDetail.sharingInfo?.isShared ?? planDetail.plan.isPublic;
    if (isShared) {
      setShowDeleteSharedModal(true);
      return;
    }
    if (!window.confirm(`${t.plansPage.deleteSimpleConfirm} (${planDetail.plan.title})`)) {
      return;
    }
    await executeDeletePlan();
  };

  const visibleEnrollmentItems = useMemo(() => {
    if (!enrollmentDetail) return [];
    if (filterStatus === "pending") {
      return enrollmentDetail.items.filter((i) => !i.isCompleted);
    }
    if (filterStatus === "done") {
      return enrollmentDetail.items.filter((i) => i.isCompleted);
    }
    return enrollmentDetail.items;
  }, [enrollmentDetail, filterStatus]);

  // Group all items visually by Day (chunking undated items into pages of 20 so huge flexible plans never freeze)
  const groupedEnrollmentItems = useMemo(() => {
    const groups: Array<{
      key: string;
      dayNumber: number | null;
      scheduledDate: string | null;
      items: typeof visibleEnrollmentItems;
    }> = [];
    const byDay = new Map<number, typeof visibleEnrollmentItems>();
    const flexibleItems: typeof visibleEnrollmentItems = [];

    for (const item of visibleEnrollmentItems) {
      if (item.dayNumber != null) {
        const arr = byDay.get(item.dayNumber) ?? [];
        arr.push(item);
        byDay.set(item.dayNumber, arr);
      } else {
        flexibleItems.push(item);
      }
    }

    for (const [dayNum, dayItems] of byDay.entries()) {
      groups.push({
        key: `day-${dayNum}`,
        dayNumber: dayNum,
        scheduledDate: dayItems[0]?.scheduledDate ?? null,
        items: dayItems,
      });
    }

    for (let i = 0; i < flexibleItems.length; i += 20) {
      groups.push({
        key: `flexible-${i}`,
        dayNumber: null,
        scheduledDate: null,
        items: flexibleItems.slice(i, i + 20),
      });
    }

    return groups;
  }, [visibleEnrollmentItems]);

  const groupedTemplateItems = useMemo(() => {
    if (!planDetail) return [];
    const groups: Array<{
      key: string;
      dayNumber: number | null;
      items: PlanItem[];
    }> = [];
    const byDay = new Map<number, PlanItem[]>();
    const flexibleItems: PlanItem[] = [];

    for (const item of planDetail.items) {
      if (item.dayNumber != null) {
        const arr = byDay.get(item.dayNumber) ?? [];
        arr.push(item);
        byDay.set(item.dayNumber, arr);
      } else {
        flexibleItems.push(item);
      }
    }

    for (const [dayNum, dayItems] of byDay.entries()) {
      groups.push({
        key: `day-${dayNum}`,
        dayNumber: dayNum,
        items: dayItems,
      });
    }

    for (let i = 0; i < flexibleItems.length; i += 20) {
      groups.push({
        key: `flexible-${i}`,
        dayNumber: null,
        items: flexibleItems.slice(i, i + 20),
      });
    }

    return groups;
  }, [planDetail]);

  const groupsPerPage = planDetail?.plan.isDated ? 12 : 1;
  const pagedEnrollmentGroups = useMemo(
    () => paginateArray(groupedEnrollmentItems, page, groupsPerPage),
    [groupedEnrollmentItems, page, groupsPerPage],
  );
  const pagedTemplateGroups = useMemo(
    () => paginateArray(groupedTemplateItems, page, groupsPerPage),
    [groupedTemplateItems, page, groupsPerPage],
  );

  const hasPendingItems = useMemo(
    () => Boolean(enrollmentDetail?.items.some((i) => !i.isCompleted)),
    [enrollmentDetail],
  );

  const handleJumpToFirstPending = () => {
    const idx = groupedEnrollmentItems.findIndex((g) =>
      g.items.some((i) => !i.isCompleted),
    );
    if (idx >= 0) {
      setPage(Math.floor(idx / groupsPerPage) + 1);
    }
  };

  const isOwner = Boolean(user && planDetail && planDetail.plan.ownerId === user.uid);

  return (
    <AppShell
      title={planDetail?.plan.title ?? t.nav.plans}
      subtitle={
        planDetail
          ? `${t.planModes?.[planDetail.plan.mode] ?? planDetail.plan.mode} | ${
              planDetail.plan.isDated && planDetail.plan.totalDays
                ? `${planDetail.plan.totalDays} ${t.common.days}`
                : t.statuses.flexible
            } | ${planDetail.plan.totalItems} ${t.common.steps}`
          : undefined
      }
      actions={
        <>
          <Link
            href="/planos"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold text-[#2A231C]"
          >
            {t.common.back}
          </Link>
          {isOwner && !enrollmentDetail && (
            <button
              type="button"
              onClick={handleDeletePlanClick}
              className="min-h-[44px] rounded-lg border border-[#C6938E] bg-[#F6E3E1] px-4 text-sm font-semibold text-[#6B2520]"
            >
              {t.common.delete}
            </button>
          )}
        </>
      }
    >
      {loading || authLoading ? (
        <LoadingPaper />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadData} />
      ) : !planDetail ? null : (
        <div className="space-y-6">
          {feedback && (
            <div
              role="status"
              className="rounded-xl border border-[#3E5C45] bg-[#E3ECE4] p-3.5 text-sm font-semibold text-[#2B4330]"
            >
              {feedback}
            </div>
          )}

          {/* Active Enrollment Summary */}
          {enrollmentDetail ? (
            <section className="space-y-4 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#5C5145]">
                    {enrollmentDetail.translation.code} -{" "}
                    {enrollmentDetail.translation.name}
                  </p>
                  <p className="mt-1 font-serif-editorial text-xl font-semibold text-[#2A231C] tabular-nums">
                    {enrollmentDetail.forecast.percentComplete}% (
                    {enrollmentDetail.forecast.completedItemsCount}/
                    {enrollmentDetail.forecast.totalItemsCount} {t.common.steps})
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {enrollmentDetail.enrollment.isDated && (
                    <button
                      type="button"
                      onClick={() => setShowRecalcModal(true)}
                      className="min-h-[44px] rounded-lg border border-[#9A562B] bg-[#F5E6DB] px-4 text-xs font-semibold text-[#7D411D] hover:bg-[#ECD4C3]"
                    >
                      {t.dashboard.recalculate}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowLeaveModal(true)}
                    className="min-h-[44px] rounded-lg border border-[#C6938E] bg-[#F6E3E1] px-4 text-xs font-semibold text-[#6B2520]"
                  >
                    {t.plansPage.leavePlan}
                  </button>
                </div>
              </div>

              <ProgressBar percentage={enrollmentDetail.forecast.percentComplete} />

              <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#EFE9DA] p-3.5 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-[#5C5145]">Início</p>
                  <p className="mt-0.5 font-semibold text-[#2A231C] tabular-nums">
                    {formatDate(enrollmentDetail.enrollment.startDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[#5C5145]">Meta original</p>
                  <p className="mt-0.5 font-semibold text-[#2A231C] tabular-nums">
                    {formatDate(enrollmentDetail.enrollment.targetEndDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[#5C5145]">{t.dashboard.completionForecast}</p>
                  <p className="mt-0.5 font-semibold text-[#3E5C45] tabular-nums">
                    {formatDate(enrollmentDetail.forecast.projectedEndDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[#5C5145]">{t.dashboard.averagePace}</p>
                  <p className="mt-0.5 font-semibold text-[#2A231C] tabular-nums">
                    {enrollmentDetail.forecast.averageChaptersPerDay > 0
                      ? `${enrollmentDetail.forecast.averageChaptersPerDay} cap./d`
                      : t.dashboard.awaitingReadings}
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <section className="flex flex-col gap-4 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-[#5C5145]">
                  {planDetail.plan.description || t.dashboard.viewSteps}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    router.push("/login");
                    return;
                  }
                  setShowEnrollModal(true);
                }}
                className="min-h-[44px] shrink-0 rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37]"
              >
                {t.plansPage.startPlan}
              </button>
            </section>
          )}

          {/* Filter controls when enrolled */}
          {enrollmentDetail && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "all" as const, label: t.common.steps },
                  { id: "pending" as const, label: "Pendentes" },
                  { id: "done" as const, label: t.statuses.completed },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setFilterStatus(f.id);
                      setPage(1);
                    }}
                    className={`min-h-[44px] rounded-lg px-4 text-xs font-semibold ${
                      filterStatus === f.id
                        ? "bg-[#3E5C45] text-[#FAF7EE]"
                        : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              {filterStatus === "all" && hasPendingItems && (
                <button
                  type="button"
                  onClick={handleJumpToFirstPending}
                  className="min-h-[44px] rounded-lg border border-[#6E4F3A] bg-[#EFE9DA] px-4 text-xs font-semibold text-[#6E4F3A] hover:bg-[#E2D9C5]"
                >
                  {t.plansPage.jumpToPending}
                </button>
              )}
            </div>
          )}

          {enrollmentDetail ? (
            <PaginationControls
              page={pagedEnrollmentGroups.pagination.page}
              totalPages={pagedEnrollmentGroups.pagination.totalPages}
              totalItems={pagedEnrollmentGroups.pagination.totalItems}
              pageSize={pagedEnrollmentGroups.pagination.pageSize}
              onPageChange={setPage}
            />
          ) : (
            <PaginationControls
              page={pagedTemplateGroups.pagination.page}
              totalPages={pagedTemplateGroups.pagination.totalPages}
              totalItems={pagedTemplateGroups.pagination.totalItems}
              pageSize={pagedTemplateGroups.pagination.pageSize}
              onPageChange={setPage}
            />
          )}

          {/* Items list grouped visually by day */}
          <div className="space-y-3">
            {enrollmentDetail
              ? pagedEnrollmentGroups.items.map((group) => (
                  <section
                    key={group.key}
                    className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between border-b border-[#E6DEC9] pb-1.5 text-xs font-semibold text-[#6E4F3A]">
                      <span>
                        {group.dayNumber != null
                          ? `${t.common.day} ${group.dayNumber}`
                          : t.statuses.flexible}
                        {group.scheduledDate ? ` (${formatDate(group.scheduledDate)})` : ""}
                      </span>
                      <span>
                        {group.items.length} {t.common.steps}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {group.items.map((item) => (
                        <div
                          key={item.id}
                          className={`flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${
                            item.isCompleted
                              ? "border-[#B7CEBC] bg-[#E3ECE4]/60"
                              : "border-[#D8CEB8] bg-[#F5F0E4]"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              checked={item.isCompleted}
                              onChange={() => handleToggleItem(item)}
                              aria-label={item.label}
                              className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-[#3E5C45]"
                            />
                            <div>
                              <p className="font-semibold text-[#2A231C]">{item.label}</p>
                              {item.log && (
                                <p className="text-xs text-[#5C5145]">
                                  {formatDate(item.log.readDate)}
                                  {item.log.mood
                                    ? ` (${t.moods?.[item.log.mood]?.label ?? item.log.mood})`
                                    : ""}
                                </p>
                              )}
                              {item.log?.comment && (
                                <p className="mt-1 text-xs italic text-[#2A231C]">
                                  &ldquo;{item.log.comment}&rdquo;
                                </p>
                              )}
                            </div>
                          </div>

                          {!item.isCompleted && (
                            <button
                              type="button"
                              onClick={() => {
                                setLogTarget(item);
                                setLogDate(getTodayClientIso());
                                setLogTranslationId(enrollmentDetail.enrollment.translationId);
                                setLogMood(null);
                                setLogComment("");
                              }}
                              className="min-h-[44px] shrink-0 rounded-lg border border-[#6E4F3A] bg-[#EFE9DA] px-3 text-xs font-semibold text-[#6E4F3A]"
                            >
                              {t.todayPage.withNotes}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                ))
              : pagedTemplateGroups.items.map((group) => (
                  <section
                    key={group.key}
                    className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between border-b border-[#E6DEC9] pb-1.5 text-xs font-semibold text-[#6E4F3A]">
                      <span>
                        {group.dayNumber != null
                          ? `${t.common.day} ${group.dayNumber}`
                          : t.statuses.flexible}
                      </span>
                      <span>
                        {group.items.length} {t.common.steps}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((item) => (
                        <span
                          key={item.id}
                          className="rounded-lg border border-[#D8CEB8] bg-[#F5F0E4] px-3 py-1.5 text-sm font-medium text-[#2A231C]"
                        >
                          {item.label}
                        </span>
                      ))}
                    </div>
                  </section>
                ))}
          </div>

          {enrollmentDetail ? (
            <PaginationControls
              page={pagedEnrollmentGroups.pagination.page}
              totalPages={pagedEnrollmentGroups.pagination.totalPages}
              totalItems={pagedEnrollmentGroups.pagination.totalItems}
              pageSize={pagedEnrollmentGroups.pagination.pageSize}
              onPageChange={(next) => {
                setPage(next);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ) : (
            <PaginationControls
              page={pagedTemplateGroups.pagination.page}
              totalPages={pagedTemplateGroups.pagination.totalPages}
              totalItems={pagedTemplateGroups.pagination.totalItems}
              pageSize={pagedTemplateGroups.pagination.pageSize}
              onPageChange={(next) => {
                setPage(next);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}
        </div>
      )}

      <EnrollModal
        open={showEnrollModal}
        plan={planDetail?.plan ?? null}
        translations={translations}
        favoriteIds={favoriteIds}
        defaultTranslationId={profile?.defaultTranslationId}
        onClose={() => setShowEnrollModal(false)}
        onSuccess={(newEnrId) => {
          setShowEnrollModal(false);
          router.push(`/planos/${planId}?enrollment=${newEnrId}`);
        }}
      />

      {enrollmentDetail && (
        <RecalculateModal
          open={showRecalcModal}
          enrollment={{
            enrollmentId: enrollmentDetail.enrollment.id,
            planTitle: enrollmentDetail.plan.title,
            targetEndDate: enrollmentDetail.enrollment.targetEndDate,
            behindItemsCount: enrollmentDetail.forecast.behindItemsCount,
            aheadItemsCount: enrollmentDetail.forecast.aheadItemsCount,
          }}
          onClose={() => setShowRecalcModal(false)}
          onRecalculated={loadData}
        />
      )}

      <ModalDialog
        open={showLeaveModal}
        title={t.plansPage.leavePlanTitle}
        onClose={() => setShowLeaveModal(false)}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#5C5145]">{t.plansPage.leavePlanDesc}</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLeaveModal(false)}
              className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              disabled={processingAction}
              onClick={handleLeavePlan}
              className="min-h-[44px] rounded-lg bg-[#8E3B36] px-5 text-sm font-semibold text-[#FAF7EE]"
            >
              {processingAction ? t.common.saving : t.plansPage.leavePlan}
            </button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={showDeleteSharedModal}
        title={t.plansPage.deleteSharedTitle}
        onClose={() => setShowDeleteSharedModal(false)}
      >
        <div className="space-y-4">
          <p className="rounded-lg border border-[#DFB99E] bg-[#F5E6DB] p-3 text-sm text-[#7D411D]">
            {t.plansPage.deleteSharedWarning}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDeleteSharedModal(false)}
              className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              disabled={processingAction}
              onClick={executeDeletePlan}
              className="min-h-[44px] rounded-lg bg-[#8E3B36] px-5 text-sm font-semibold text-[#FAF7EE]"
            >
              {processingAction ? t.common.saving : t.common.confirm}
            </button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={Boolean(logTarget)}
        title={logTarget ? `${logTarget.label}` : t.todayPage.confirmReading}
        onClose={() => setLogTarget(null)}
      >
        <form onSubmit={handleSaveItemWithNotes} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2A231C]">
                {t.todayPage.translationRead}
              </label>
              <TranslationSelect
                translations={translations}
                favoriteIds={favoriteIds}
                value={logTranslationId}
                onChange={setLogTranslationId}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#2A231C]">
                {t.todayPage.readDate}
              </label>
              <input
                type="date"
                required
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[#2A231C]">
              {t.todayPage.moodPrompt}
            </p>
            <MoodSelector value={logMood} onChange={setLogMood} />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2A231C]">
              {t.todayPage.commentPrompt}
            </label>
            <textarea
              rows={3}
              value={logComment}
              onChange={(e) => setLogComment(e.target.value)}
              className="w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLogTarget(null)}
              className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submittingLog}
              className="min-h-[44px] rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE]"
            >
              {submittingLog ? t.common.saving : t.common.save}
            </button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}

export default function PlanDetailPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Bible Marathon">
          <LoadingPaper />
        </AppShell>
      }
    >
      <PlanDetailContent />
    </Suspense>
  );
}
