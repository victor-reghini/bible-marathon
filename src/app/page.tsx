"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { ReadingPlan } from "@/domain/entities/reading-plan";
import type { DashboardMetrics, PlanProgressSummary } from "@/domain/value-objects/metrics";
import { AppShell } from "@/presentation/components/app-shell";
import { RecalculateModal } from "@/presentation/components/plan-modals";
import {
  EmptyPaperState,
  ErrorBanner,
  LoadingPaper,
  ProgressBar,
} from "@/presentation/components/ui-primitives";
import { useAuth } from "@/presentation/context/auth-context";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch, getTodayClientIso } from "@/presentation/lib/api-client";

const STATUS_STYLE: Record<
  PlanProgressSummary["forecast"]["scheduleStatus"],
  string
> = {
  on_track: "bg-[#E3ECE4] text-[#2B4330] border-[#B7CEBC]",
  ahead: "bg-[#E3ECE4] text-[#2B4330] border-[#B7CEBC]",
  behind: "bg-[#F5E6DB] text-[#7D411D] border-[#DFB99E]",
  completed: "bg-[#ECE3D8] text-[#4E3626] border-[#CBBAA5]",
  flexible: "bg-[#EFE9DA] text-[#5C5145] border-[#D8CEB8]",
};

export default function DashboardPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const { t, formatDate } = useI18n();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [publicPlans, setPublicPlans] = useState<ReadingPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accountDeletedNotice, setAccountDeletedNotice] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const qs = new URLSearchParams(window.location.search);
      if (qs.get("contaExcluida") === "1") {
        setAccountDeletedNotice(true);
      }
    }
  }, []);

  const [recalcTarget, setRecalcTarget] = useState<{
    enrollmentId: string;
    planTitle: string;
    targetEndDate: string | null;
    behindItemsCount: number;
    aheadItemsCount: number;
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      if (user) {
        const today = getTodayClientIso();
        const res = await apiFetch<{ dashboard: DashboardMetrics }>(
          `/api/dashboard?today=${today}`,
        );
        setMetrics(res.dashboard);
      } else {
        const res = await apiFetch<{ plans: ReadingPlan[] }>("/api/plans/public", {
          requireAuth: false,
        });
        setPublicPlans(res.plans);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar painel.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      loadDashboard();
    }
  }, [authLoading, loadDashboard]);

  if (authLoading || loading) {
    return (
      <AppShell title="Bible Marathon" subtitle={t.dashboard.subtitle}>
        <LoadingPaper />
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <div className="space-y-8">
          {accountDeletedNotice && (
            <div
              role="status"
              className="rounded-xl border border-[#3E5C45] bg-[#E3ECE4] p-4 text-sm font-semibold text-[#2B4330]"
            >
              {t.dashboard.accountDeletedNotice}
            </div>
          )}
          <section className="rounded-2xl border border-[#D8CEB8] bg-[#FAF7EE] p-6 sm:p-8">
            <h1 className="font-serif-editorial text-2xl font-semibold tracking-tight text-[#2A231C] sm:text-4xl">
              {t.dashboard.heroTitle}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#5C5145]">
              {t.dashboard.heroSubtitle}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/cadastro"
                className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37]"
              >
                {t.dashboard.createFreeAccount}
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#6E4F3A] bg-[#EFE9DA] px-5 text-sm font-semibold text-[#6E4F3A] hover:bg-[#E5DCC7]"
              >
                {t.dashboard.alreadyHaveAccount}
              </Link>
            </div>
          </section>

          {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
                {t.dashboard.publicPlansTitle}
              </h2>
              <Link
                href="/planos"
                className="text-sm font-semibold text-[#3E5C45] underline-offset-4 hover:underline"
              >
                {t.dashboard.seeAll}
              </Link>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {publicPlans.map((plan) => (
                <article
                  key={plan.id}
                  className="flex flex-col justify-between rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6E4F3A]">
                      <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5">
                        {t.planModes?.[plan.mode] ?? plan.mode}
                      </span>
                      <span>
                        {plan.isDated && plan.totalDays
                          ? `${plan.totalDays} ${t.common.days}`
                          : t.statuses.flexible}
                      </span>
                      <span>
                        {plan.totalItems} {t.common.steps}
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-serif-editorial text-lg font-semibold text-[#2A231C]">
                      {plan.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#5C5145]">{plan.description}</p>
                  </div>
                  <div className="mt-4 border-t border-[#E6DEC9] pt-3">
                    <Link
                      href={`/planos/${plan.id}`}
                      className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#3E5C45] hover:underline"
                    >
                      {t.dashboard.viewSteps}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </AppShell>
    );
  }

  const pendingToday = metrics?.todayItems.filter((i) => !i.isCompleted) ?? [];
  const overdueCount = pendingToday.filter((i) => i.isOverdue).length;

  return (
    <AppShell
      title={`${t.dashboard.hello}, ${profile?.displayName || user.displayName || "Reader"}`}
      subtitle={t.dashboard.subtitle}
      actions={
        <>
          <Link
            href="/hoje"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-4 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37]"
          >
            {t.dashboard.logReading}
          </Link>
          <Link
            href="/planos/novo"
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#6E4F3A] bg-[#FAF7EE] px-4 text-sm font-semibold text-[#6E4F3A] hover:bg-[#ECE3D8]"
          >
            {t.dashboard.newPlan}
          </Link>
        </>
      }
    >
      {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

      {metrics && (
        <div className="space-y-8">
          <section className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                  {t.dashboard.todayReading} ({formatDate(getTodayClientIso())})
                </h2>
                {pendingToday.length > 0 ? (
                  <p className="mt-1 text-sm text-[#5C5145]">
                    {t.dashboard.pendingTodayPrefix}{" "}
                    <span className="font-semibold text-[#2A231C]">
                      {pendingToday.length}
                    </span>{" "}
                    {t.dashboard.pendingTodaySuffix}
                    {overdueCount > 0 ? ` (${overdueCount} ${t.dashboard.overdueLabel})` : ""}.
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-[#5C5145]">{t.dashboard.noPendingToday}</p>
                )}
              </div>
              <Link
                href="/hoje"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-[#6E4F3A] px-4 text-sm font-semibold text-[#FAF7EE] hover:bg-[#573E2D]"
              >
                {pendingToday.length > 0 ? t.dashboard.openToday : t.dashboard.addManual}
              </Link>
            </div>

            {pendingToday.length > 0 && (
              <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {pendingToday.slice(0, 6).map((item) => (
                  <li
                    key={`${item.enrollmentId}-${item.planItemId}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#D8CEB8] bg-[#EFE9DA] px-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#2A231C]">{item.label}</p>
                      <p className="truncate text-xs text-[#5C5145]">
                        {item.planTitle} ({item.translationCode})
                      </p>
                    </div>
                    {item.isOverdue && (
                      <span className="shrink-0 rounded border border-[#DFB99E] bg-[#F5E6DB] px-2 py-0.5 text-[11px] font-semibold text-[#7D411D]">
                        {t.dashboard.lateBadge}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Reading metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-4">
              <p className="text-xs font-semibold text-[#5C5145]">{t.dashboard.uniqueChapters}</p>
              <p className="mt-1 font-serif-editorial text-2xl font-semibold text-[#2A231C] tabular-nums">
                {metrics.uniqueChaptersReadAllTranslations}
              </p>
            </div>
            <div className="rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-4">
              <p className="text-xs font-semibold text-[#5C5145]">{t.dashboard.currentStreak}</p>
              <p className="mt-1 font-serif-editorial text-2xl font-semibold text-[#3E5C45] tabular-nums">
                {metrics.currentStreakDays}{" "}
                <span className="font-sans text-sm font-medium">{t.common.days}</span>
              </p>
            </div>
            <div className="rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-4">
              <p className="text-xs font-semibold text-[#5C5145]">{t.dashboard.readingsMonth}</p>
              <p className="mt-1 font-serif-editorial text-2xl font-semibold text-[#2A231C] tabular-nums">
                {metrics.readingsThisMonth}
              </p>
            </div>
            <div className="rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-4">
              <p className="text-xs font-semibold text-[#5C5145]">{t.dashboard.completedPlans}</p>
              <p className="mt-1 font-serif-editorial text-2xl font-semibold text-[#6E4F3A] tabular-nums">
                {metrics.completedPlansCount}
              </p>
            </div>
          </section>

          {/* Progress by Plan */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
                {t.dashboard.byPlanTitle}
              </h2>
              <Link
                href="/planos"
                className="text-sm font-semibold text-[#3E5C45] hover:underline"
              >
                {t.dashboard.managePlans}
              </Link>
            </div>

            {metrics.planSummaries.length === 0 ? (
              <EmptyPaperState
                title={t.dashboard.noPlansTitle}
                description={t.dashboard.noPlansDesc}
                action={
                  <div className="flex flex-wrap gap-3">
                    <Link
                      href="/planos"
                      className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-4 text-sm font-semibold text-[#FAF7EE]"
                    >
                      {t.dashboard.explorePlans}
                    </Link>
                    <Link
                      href="/planos/novo"
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-[#6E4F3A] bg-[#EFE9DA] px-4 text-sm font-semibold text-[#6E4F3A]"
                    >
                      {t.dashboard.createCustomPlan}
                    </Link>
                  </div>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {metrics.planSummaries.map((summary) => {
                  const statusLabel =
                    t.statuses?.[summary.forecast.scheduleStatus] ??
                    summary.forecast.scheduleStatus;
                  const barTone =
                    summary.forecast.scheduleStatus === "behind"
                      ? "behind"
                      : summary.forecast.scheduleStatus === "completed"
                        ? "brown"
                        : "green";

                  return (
                    <article
                      key={summary.enrollmentId}
                      className="flex flex-col justify-between rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/planos/${summary.planId}?enrollment=${summary.enrollmentId}`}
                              className="font-serif-editorial text-lg font-semibold text-[#2A231C] hover:text-[#3E5C45] hover:underline"
                            >
                              {summary.planTitle}
                            </Link>
                            <p className="text-xs text-[#5C5145]">
                              {summary.translationCode} |{" "}
                              {t.planModes?.[summary.planMode] ?? summary.planMode}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded border px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[summary.forecast.scheduleStatus]}`}
                          >
                            {statusLabel}
                          </span>
                        </div>

                        <div>
                          <div className="mb-1.5 flex items-baseline justify-between text-sm">
                            <span className="font-semibold text-[#2A231C] tabular-nums">
                              {summary.forecast.percentComplete}%
                            </span>
                            <span className="text-xs text-[#5C5145] tabular-nums">
                              {summary.forecast.completedItemsCount}/{summary.forecast.totalItemsCount}{" "}
                              {t.common.steps}
                            </span>
                          </div>
                          <ProgressBar
                            percentage={summary.forecast.percentComplete}
                            tone={barTone}
                            label={summary.planTitle}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#EFE9DA] p-3 text-xs text-[#5C5145]">
                          <div>
                            <p className="font-medium">{t.dashboard.completionForecast}</p>
                            <p className="mt-0.5 font-semibold text-[#2A231C] tabular-nums">
                              {formatDate(summary.forecast.projectedEndDate)}
                            </p>
                          </div>
                          <div>
                            <p className="font-medium">{t.dashboard.averagePace}</p>
                            <p className="mt-0.5 font-semibold text-[#2A231C] tabular-nums">
                              {summary.forecast.averageChaptersPerDay > 0
                                ? `${summary.forecast.averageChaptersPerDay} cap./d`
                                : t.dashboard.awaitingReadings}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DEC9] pt-3">
                        <Link
                          href={`/planos/${summary.planId}?enrollment=${summary.enrollmentId}`}
                          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[#3E5C45] hover:underline"
                        >
                          {t.dashboard.viewSteps}
                        </Link>
                        {summary.forecast.needsRecalculation && (
                          <button
                            type="button"
                            onClick={() =>
                              setRecalcTarget({
                                enrollmentId: summary.enrollmentId,
                                planTitle: summary.planTitle,
                                targetEndDate: summary.targetEndDate,
                                behindItemsCount: summary.forecast.behindItemsCount,
                                aheadItemsCount: summary.forecast.aheadItemsCount,
                              })
                            }
                            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#9A562B] bg-[#F5E6DB] px-3.5 text-xs font-semibold text-[#7D411D] hover:bg-[#ECD4C3]"
                          >
                            {t.dashboard.recalculate}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Progress by Translation */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
                {t.dashboard.byTranslationTitle}
              </h2>
              <Link
                href="/diario?tab=traducoes"
                className="text-sm font-semibold text-[#3E5C45] hover:underline"
              >
                {t.dashboard.detailTranslations}
              </Link>
            </div>

            {metrics.translationSummaries.length === 0 ? (
              <EmptyPaperState
                title={t.dashboard.noTranslationsTitle}
                description={t.dashboard.noTranslationsDesc}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {metrics.translationSummaries.map((tr) => (
                  <article
                    key={tr.translationId}
                    className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                          {tr.code} - {tr.name}
                        </h3>
                        <p className="text-xs text-[#5C5145]">
                          {tr.totalBooks} {t.common.books}
                        </p>
                      </div>
                      <span className="font-serif-editorial text-lg font-semibold text-[#6E4F3A] tabular-nums">
                        {tr.percentage}%
                      </span>
                    </div>

                    <div className="mt-3">
                      <ProgressBar
                        percentage={tr.percentage}
                        tone="brown"
                        label={tr.code}
                      />
                      <div className="mt-1.5 flex justify-between text-xs text-[#5C5145] tabular-nums">
                        <span>
                          {tr.chaptersRead}/{tr.totalChapters} {t.common.chapters}
                        </span>
                        <span>
                          {tr.booksCompleted}/{tr.totalBooks} {t.common.books}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 border-t border-[#E6DEC9] pt-2.5 text-xs text-[#5C5145]">
                      {tr.completedPlans.length > 0 ? (
                        <p>
                          {t.dashboard.completedInTranslation}{" "}
                          <span className="font-semibold text-[#2A231C]">
                            {tr.completedPlans.map((p) => p.planTitle).join(", ")}
                          </span>
                        </p>
                      ) : (
                        <p>{t.dashboard.noneCompletedInTranslation}</p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <RecalculateModal
        open={Boolean(recalcTarget)}
        enrollment={recalcTarget}
        onClose={() => setRecalcTarget(null)}
        onRecalculated={loadDashboard}
      />
    </AppShell>
  );
}
