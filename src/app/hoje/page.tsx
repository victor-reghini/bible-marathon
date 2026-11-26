"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import {
  getBookChaptersForCanon,
  isBookInCanon,
  type BibleBook,
  type BibleTranslation,
} from "@/domain/entities/bible";
import type { MoodType } from "@/domain/entities/reading-log";
import type {
  DashboardMetrics,
  TodayPlanItemSummary,
} from "@/domain/value-objects/metrics";
import { paginateArray } from "@/domain/value-objects/pagination";
import { AppShell } from "@/presentation/components/app-shell";
import { TranslationSelect } from "@/presentation/components/translation-select";
import {
  EmptyPaperState,
  ErrorBanner,
  LoadingPaper,
  ModalDialog,
  MoodSelector,
  PaginationControls,
} from "@/presentation/components/ui-primitives";
import { useAuth } from "@/presentation/context/auth-context";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch, getTodayClientIso } from "@/presentation/lib/api-client";

export default function TodayReadingPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const { t, getBookName, formatDate } = useI18n();
  const [tab, setTab] = useState<"plan" | "manual">("plan");
  const [todayPage, setTodayPage] = useState(1);
  const [dashboard, setDashboard] = useState<DashboardMetrics | null>(null);
  const [books, setBooks] = useState<BibleBook[]>([]);
  const [translations, setTranslations] = useState<BibleTranslation[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Plan item completion modal state
  const [selectedItem, setSelectedItem] = useState<TodayPlanItemSummary | null>(null);
  const [itemTranslationId, setItemTranslationId] = useState("");
  const [itemDate, setItemDate] = useState(getTodayClientIso());
  const [itemMood, setItemMood] = useState<MoodType | null>(null);
  const [itemComment, setItemComment] = useState("");
  const [submittingItem, setSubmittingItem] = useState(false);

  // Manual reading form state
  const [manualTranslationId, setManualTranslationId] = useState("");
  const [manualBookId, setManualBookId] = useState("gen");
  const [manualChapterStart, setManualChapterStart] = useState(1);
  const [manualChapterEnd, setManualChapterEnd] = useState(1);
  const [manualVerseStart, setManualVerseStart] = useState("");
  const [manualVerseEnd, setManualVerseEnd] = useState("");
  const [manualDate, setManualDate] = useState(getTodayClientIso());
  const [manualMood, setManualMood] = useState<MoodType | null>(null);
  const [manualComment, setManualComment] = useState("");
  const [submittingManual, setSubmittingManual] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const today = getTodayClientIso();
      const [dashRes, booksRes, trRes] = await Promise.all([
        apiFetch<{ dashboard: DashboardMetrics }>(`/api/dashboard?today=${today}`),
        apiFetch<{ books: BibleBook[] }>("/api/bible/books", { requireAuth: false }),
        apiFetch<{ translations: BibleTranslation[]; favoriteIds: string[] }>(
          "/api/translations",
        ),
      ]);
      setDashboard(dashRes.dashboard);
      setBooks(booksRes.books);
      setTranslations(trRes.translations);
      setFavoriteIds(trRes.favoriteIds ?? []);

      setManualTranslationId((prev) => {
        if (prev) return prev;
        return (
          profile?.defaultTranslationId ||
          trRes.favoriteIds?.[0] ||
          trRes.translations[0]?.id ||
          ""
        );
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar leituras.");
    } finally {
      setLoading(false);
    }
  }, [user, profile?.defaultTranslationId]);

  useEffect(() => {
    if (!authLoading) {
      loadData();
    }
  }, [authLoading, loadData]);

  // Group today's items by plan + dayNumber (chunking large flexible groups into <= 15 items)
  const groupedTodaySections = useMemo(() => {
    if (!dashboard) return [];
    const groups = new Map<
      string,
      {
        key: string;
        planTitle: string;
        dayNumber: number | null;
        scheduledDate: string | null;
        items: TodayPlanItemSummary[];
      }
    >();
    for (const item of dashboard.todayItems) {
      const key = `${item.enrollmentId}::${item.dayNumber ?? "free"}`;
      let group = groups.get(key);
      if (!group) {
        group = {
          key,
          planTitle: item.planTitle,
          dayNumber: item.dayNumber,
          scheduledDate: item.scheduledDate,
          items: [],
        };
        groups.set(key, group);
      }
      group.items.push(item);
    }

    const result: Array<{
      key: string;
      planTitle: string;
      dayNumber: number | null;
      scheduledDate: string | null;
      items: TodayPlanItemSummary[];
    }> = [];

    for (const g of groups.values()) {
      if (g.dayNumber == null && g.items.length > 15) {
        for (let i = 0; i < g.items.length; i += 15) {
          result.push({
            ...g,
            key: `${g.key}-chunk-${i}`,
            items: g.items.slice(i, i + 15),
          });
        }
      } else {
        result.push(g);
      }
    }
    return result;
  }, [dashboard]);

  const pagedTodaySections = useMemo(
    () => paginateArray(groupedTodaySections, todayPage, 8),
    [groupedTodaySections, todayPage],
  );

  const activeTranslation = useMemo(
    () => translations.find((t) => t.id === manualTranslationId) ?? translations[0],
    [translations, manualTranslationId],
  );

  const availableManualBooks = useMemo(() => {
    const canon = activeTranslation?.canonType ?? "protestant_66";
    return books.filter((b) => isBookInCanon(b, canon));
  }, [books, activeTranslation]);

  const selectedManualBook = useMemo(
    () =>
      availableManualBooks.find((b) => b.id === manualBookId) ??
      availableManualBooks[0],
    [availableManualBooks, manualBookId],
  );

  const maxManualChapters = selectedManualBook
    ? getBookChaptersForCanon(
        selectedManualBook,
        activeTranslation?.canonType ?? "protestant_66",
      )
    : 50;

  const openPlanItemModal = (item: TodayPlanItemSummary) => {
    setSelectedItem(item);
    setItemTranslationId(item.translationId);
    setItemDate(getTodayClientIso());
    setItemMood(null);
    setItemComment("");
  };

  const handleConfirmPlanItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSubmittingItem(true);
    setError(null);
    try {
      const res = await apiFetch<{ enrollmentCompleted: boolean }>("/api/readings", {
        method: "POST",
        body: JSON.stringify({
          source: "plan",
          enrollmentId: selectedItem.enrollmentId,
          planItemId: selectedItem.planItemId,
          translationId: itemTranslationId || selectedItem.translationId,
          readDate: itemDate,
          mood: itemMood,
          comment: itemComment.trim() || null,
        }),
      });
      setSelectedItem(null);
      setFeedback(
        res.enrollmentCompleted
          ? `${selectedItem.label} (${t.statuses.completed})`
          : `${selectedItem.label}`,
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao registrar etapa.");
    } finally {
      setSubmittingItem(false);
    }
  };

  const handleQuickCheck = async (item: TodayPlanItemSummary) => {
    setError(null);
    try {
      const res = await apiFetch<{ enrollmentCompleted: boolean }>("/api/readings", {
        method: "POST",
        body: JSON.stringify({
          source: "plan",
          enrollmentId: item.enrollmentId,
          planItemId: item.planItemId,
          translationId: item.translationId,
          readDate: getTodayClientIso(),
          mood: null,
          comment: null,
        }),
      });
      setFeedback(
        res.enrollmentCompleted
          ? `${item.planTitle}: ${t.statuses.completed}`
          : `${item.label}`,
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao marcar leitura.");
    }
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedManualBook || !activeTranslation) return;
    setError(null);
    setFeedback(null);
    setSubmittingManual(true);
    try {
      const vStart = manualVerseStart ? Number(manualVerseStart) : null;
      const vEnd = manualVerseEnd ? Number(manualVerseEnd) : null;
      await apiFetch("/api/readings", {
        method: "POST",
        body: JSON.stringify({
          source: "manual",
          translationId: activeTranslation.id,
          bookId: selectedManualBook.id,
          chapterStart: manualChapterStart,
          chapterEnd: Math.max(manualChapterStart, manualChapterEnd),
          verseStart: vStart,
          verseEnd: vEnd,
          readDate: manualDate,
          mood: manualMood,
          comment: manualComment.trim() || null,
        }),
      });
      setManualComment("");
      setManualMood(null);
      setManualVerseStart("");
      setManualVerseEnd("");
      setFeedback(
        `${getBookName(selectedManualBook.id, selectedManualBook.name)} (${activeTranslation.code})`,
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao registrar leitura manual.");
    } finally {
      setSubmittingManual(false);
    }
  };

  return (
    <AppShell title={t.todayPage.title} subtitle={t.todayPage.subtitle}>
      {authLoading || loading ? (
        <LoadingPaper />
      ) : !user ? (
        <EmptyPaperState
          title={t.todayPage.signInTitle}
          description={t.todayPage.signInDesc}
          action={
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE]"
            >
              {t.nav.signIn}
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {error && <ErrorBanner message={error} onRetry={loadData} />}

          {feedback && (
            <div
              role="status"
              className="rounded-xl border border-[#3E5C45] bg-[#E3ECE4] p-3.5 text-sm font-semibold text-[#2B4330]"
            >
              {feedback}
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-2 border-b border-[#D8CEB8] pb-3">
            <button
              type="button"
              onClick={() => setTab("plan")}
              className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold transition-colors ${
                tab === "plan"
                  ? "bg-[#3E5C45] text-[#FAF7EE]"
                  : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C] hover:bg-[#EFE9DA]"
              }`}
            >
              {t.todayPage.planStepsTab} ({dashboard?.todayItems.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setTab("manual")}
              className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold transition-colors ${
                tab === "manual"
                  ? "bg-[#6E4F3A] text-[#FAF7EE]"
                  : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C] hover:bg-[#EFE9DA]"
              }`}
            >
              {t.todayPage.manualTab}
            </button>
          </div>

          {tab === "plan" ? (
            groupedTodaySections.length === 0 ? (
              <EmptyPaperState
                title={t.todayPage.noPendingTitle}
                description={t.todayPage.noPendingDesc}
                action={
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setTab("manual")}
                      className="min-h-[44px] rounded-lg bg-[#6E4F3A] px-4 text-sm font-semibold text-[#FAF7EE]"
                    >
                      {t.dashboard.addManual}
                    </button>
                    <Link
                      href="/planos"
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-[#3E5C45] bg-[#FAF7EE] px-4 text-sm font-semibold text-[#3E5C45]"
                    >
                      {t.nav.plans}
                    </Link>
                  </div>
                }
              />
            ) : (
              <div className="space-y-4">
                {pagedTodaySections.items.map((group) => (
                  <section
                    key={group.key}
                    className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DEC9] pb-2">
                      <div>
                        <h2 className="font-serif-editorial text-base font-semibold text-[#2A231C]">
                          {group.planTitle}
                        </h2>
                        <p className="text-xs text-[#5C5145]">
                          {group.dayNumber ? `${t.common.day} ${group.dayNumber}` : t.statuses.flexible}
                          {group.scheduledDate ? ` (${formatDate(group.scheduledDate)})` : ""}
                        </p>
                      </div>
                      <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5 text-xs font-semibold text-[#5C5145]">
                        {group.items.length} {t.common.steps}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {group.items.map((item) => (
                        <div
                          key={`${item.enrollmentId}-${item.planItemId}`}
                          className="flex flex-col gap-2.5 rounded-lg border border-[#D8CEB8] bg-[#F5F0E4] p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-serif-editorial text-base font-semibold text-[#2A231C]">
                              {item.label}
                            </span>
                            <span className="text-xs text-[#5C5145]">
                              ({item.translationCode})
                            </span>
                            {item.isOverdue && (
                              <span className="rounded border border-[#DFB99E] bg-[#F5E6DB] px-2 py-0.5 text-[11px] font-semibold text-[#7D411D]">
                                {t.dashboard.lateBadge}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => openPlanItemModal(item)}
                              className="min-h-[44px] rounded-lg border border-[#6E4F3A] bg-[#EFE9DA] px-3.5 text-xs font-semibold text-[#6E4F3A] hover:bg-[#ECE3D8]"
                            >
                              {t.todayPage.withNotes}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickCheck(item)}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#3E5C45] px-4 text-xs font-semibold text-[#FAF7EE] hover:bg-[#314A37]"
                            >
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              <span>{t.todayPage.markRead}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
                <PaginationControls
                  page={pagedTodaySections.pagination.page}
                  totalPages={pagedTodaySections.pagination.totalPages}
                  totalItems={pagedTodaySections.pagination.totalItems}
                  pageSize={pagedTodaySections.pagination.pageSize}
                  onPageChange={(next) => {
                    setTodayPage(next);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              </div>
            )
          ) : (
            <form
              onSubmit={handleManualSubmit}
              className="space-y-5 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5 sm:p-6"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="manual-translation"
                    className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                  >
                    {t.todayPage.translationRead}
                  </label>
                  <TranslationSelect
                    id="manual-translation"
                    translations={translations}
                    favoriteIds={favoriteIds}
                    value={activeTranslation?.id ?? ""}
                    onChange={setManualTranslationId}
                  />
                </div>

                <div>
                  <label
                    htmlFor="manual-date"
                    className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                  >
                    {t.todayPage.readDate}
                  </label>
                  <input
                    id="manual-date"
                    type="date"
                    required
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="manual-book"
                    className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                  >
                    {t.todayPage.bookLabel}
                  </label>
                  <select
                    id="manual-book"
                    value={selectedManualBook?.id ?? ""}
                    onChange={(e) => {
                      setManualBookId(e.target.value);
                      setManualChapterStart(1);
                      setManualChapterEnd(1);
                    }}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
                  >
                    {availableManualBooks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {getBookName(b.id, b.name)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="manual-ch-start"
                    className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                  >
                    {t.todayPage.chStart} (1-{maxManualChapters})
                  </label>
                  <input
                    id="manual-ch-start"
                    type="number"
                    min={1}
                    max={maxManualChapters}
                    required
                    value={manualChapterStart}
                    onChange={(e) => {
                      const val = Math.max(
                        1,
                        Math.min(maxManualChapters, Number(e.target.value) || 1),
                      );
                      setManualChapterStart(val);
                      if (manualChapterEnd < val) setManualChapterEnd(val);
                    }}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="manual-ch-end"
                    className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                  >
                    {t.todayPage.chEnd}
                  </label>
                  <input
                    id="manual-ch-end"
                    type="number"
                    min={manualChapterStart}
                    max={maxManualChapters}
                    required
                    value={manualChapterEnd}
                    onChange={(e) =>
                      setManualChapterEnd(
                        Math.max(
                          manualChapterStart,
                          Math.min(maxManualChapters, Number(e.target.value) || manualChapterStart),
                        ),
                      )
                    }
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="manual-v-start"
                    className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                  >
                    {t.todayPage.vStart}
                  </label>
                  <input
                    id="manual-v-start"
                    type="number"
                    min={1}
                    placeholder="1"
                    value={manualVerseStart}
                    onChange={(e) => setManualVerseStart(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="manual-v-end"
                    className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                  >
                    {t.todayPage.vEnd}
                  </label>
                  <input
                    id="manual-v-end"
                    type="number"
                    min={1}
                    placeholder="12"
                    value={manualVerseEnd}
                    onChange={(e) => setManualVerseEnd(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-[#2A231C]">
                  {t.todayPage.moodPrompt}
                </p>
                <MoodSelector value={manualMood} onChange={setManualMood} />
              </div>

              <div>
                <label
                  htmlFor="manual-comment"
                  className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                >
                  {t.todayPage.commentPrompt}
                </label>
                <textarea
                  id="manual-comment"
                  rows={3}
                  value={manualComment}
                  onChange={(e) => setManualComment(e.target.value)}
                  placeholder={t.todayPage.commentPlaceholder}
                  className="w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] p-3 text-sm text-[#2A231C] placeholder:text-[#7B6E5F]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingManual}
                className="min-h-[44px] rounded-lg bg-[#3E5C45] px-6 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37] disabled:opacity-60"
              >
                {submittingManual ? t.common.saving : t.todayPage.saveReading}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Modal for Plan Item with Mood & Comment */}
      <ModalDialog
        open={Boolean(selectedItem)}
        title={selectedItem ? `${selectedItem.label}` : t.todayPage.confirmReading}
        onClose={() => setSelectedItem(null)}
      >
        {selectedItem && (
          <form onSubmit={handleConfirmPlanItem} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="item-tr"
                  className="mb-1 block text-sm font-semibold text-[#2A231C]"
                >
                  {t.todayPage.translationRead}
                </label>
                <TranslationSelect
                  id="item-tr"
                  translations={translations}
                  favoriteIds={favoriteIds}
                  value={itemTranslationId}
                  onChange={setItemTranslationId}
                />
              </div>
              <div>
                <label
                  htmlFor="item-date"
                  className="mb-1 block text-sm font-semibold text-[#2A231C]"
                >
                  {t.todayPage.readDate}
                </label>
                <input
                  id="item-date"
                  type="date"
                  required
                  value={itemDate}
                  onChange={(e) => setItemDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold text-[#2A231C]">
                {t.todayPage.moodPrompt}
              </p>
              <MoodSelector value={itemMood} onChange={setItemMood} />
            </div>

            <div>
              <label
                htmlFor="item-comment"
                className="mb-1 block text-sm font-semibold text-[#2A231C]"
              >
                {t.todayPage.commentPrompt}
              </label>
              <textarea
                id="item-comment"
                rows={3}
                value={itemComment}
                onChange={(e) => setItemComment(e.target.value)}
                placeholder={t.todayPage.commentPlaceholder}
                className="w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] p-3 text-sm text-[#2A231C]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold text-[#2A231C]"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submittingItem}
                className="min-h-[44px] rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37] disabled:opacity-60"
              >
                {submittingItem ? t.common.saving : t.todayPage.confirmReading}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </AppShell>
  );
}
