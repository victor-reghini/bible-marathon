"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import type { BibleTranslation, CanonType } from "@/domain/entities/bible";
import type { MoodType } from "@/domain/entities/reading-log";
import type { TranslationProgressSummary } from "@/domain/value-objects/metrics";
import {
  paginateArray,
  type PaginationMeta,
} from "@/domain/value-objects/pagination";
import type { EnrichedReadingLogItem } from "@/application/use-cases/get-reading-history.use-case";
import { AppShell } from "@/presentation/components/app-shell";
import { TranslationSelect } from "@/presentation/components/translation-select";
import {
  EmptyPaperState,
  ErrorBanner,
  LoadingPaper,
  ModalDialog,
  MoodSelector,
  PaginationControls,
  ProgressBar,
} from "@/presentation/components/ui-primitives";
import { useAuth } from "@/presentation/context/auth-context";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { MOOD_OPTIONS, apiFetch } from "@/presentation/lib/api-client";

function DiaryAndTranslationsContent() {
  const { user, loading: authLoading } = useAuth();
  const { t, getBookName, formatDate } = useI18n();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "traducoes" ? "traducoes" : "historico";

  const [tab, setTab] = useState<"historico" | "traducoes">(initialTab);
  const [logs, setLogs] = useState<EnrichedReadingLogItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [translationsPage, setTranslationsPage] = useState(1);
  const [translationDetails, setTranslationDetails] = useState<
    TranslationProgressSummary[]
  >([]);
  const [allTranslations, setAllTranslations] = useState<BibleTranslation[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [filterTranslationId, setFilterTranslationId] = useState("");
  const [filterMood, setFilterMood] = useState<string>("");
  const [expandedTranslationId, setExpandedTranslationId] = useState<string | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Edit log modal
  const [editTarget, setEditTarget] = useState<EnrichedReadingLogItem | null>(null);
  const [editMood, setEditMood] = useState<MoodType | null>(null);
  const [editComment, setEditComment] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Custom translation modal
  const [showCustomTrModal, setShowCustomTrModal] = useState(false);
  const [customCode, setCustomCode] = useState("");
  const [customName, setCustomName] = useState("");
  const [customCanon, setCustomCanon] = useState<CanonType>("protestant_66");
  const [savingTr, setSavingTr] = useState(false);

  const loadHistory = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      qs.set("page", String(page));
      qs.set("pageSize", "15");
      if (filterTranslationId) qs.set("translationId", filterTranslationId);
      if (filterMood) qs.set("mood", filterMood);

      const [histRes, trRes] = await Promise.all([
        apiFetch<{
          logs: EnrichedReadingLogItem[];
          pagination: PaginationMeta;
          translationDetails: TranslationProgressSummary[];
        }>(`/api/readings?${qs.toString()}`),
        apiFetch<{ translations: BibleTranslation[]; favoriteIds: string[] }>(
          "/api/translations",
        ),
      ]);
      setLogs(histRes.logs);
      setPagination(histRes.pagination);
      if (histRes.pagination && histRes.pagination.page !== page) {
        setPage(histRes.pagination.page);
      }
      setTranslationDetails(histRes.translationDetails);
      setAllTranslations(trRes.translations);
      setFavoriteIds(trRes.favoriteIds ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar histórico.");
    } finally {
      setLoading(false);
    }
  }, [user, filterTranslationId, filterMood, page]);

  const pagedTranslations = useMemo(
    () => paginateArray(translationDetails, translationsPage, 6),
    [translationDetails, translationsPage],
  );

  useEffect(() => {
    if (!authLoading) {
      loadHistory();
    }
  }, [authLoading, loadHistory]);

  const handleDeleteLog = async (id: string) => {
    if (!window.confirm(`${t.common.delete}?`)) return;
    setError(null);
    try {
      await apiFetch(`/api/readings/${id}`, { method: "DELETE" });
      setFeedback(t.common.delete);
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao remover registro.");
    }
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    setError(null);
    try {
      await apiFetch(`/api/readings/${editTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          mood: editMood,
          comment: editComment.trim() || null,
        }),
      });
      setEditTarget(null);
      setFeedback(t.common.save);
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar registro.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleFavorite = async (translationId: string) => {
    try {
      const res = await apiFetch<{ favorited: boolean; favoriteIds: string[] }>(
        "/api/translations/favorites",
        {
          method: "POST",
          body: JSON.stringify({ translationId }),
        },
      );
      setFavoriteIds(res.favoriteIds);
    } catch {
      // Ignore
    }
  };

  const handleCreateCustomTranslation = async (e: FormEvent) => {
    e.preventDefault();
    setSavingTr(true);
    setError(null);
    try {
      await apiFetch("/api/translations", {
        method: "POST",
        body: JSON.stringify({
          code: customCode.trim().toUpperCase(),
          name: customName.trim(),
          language: "pt-BR",
          canonType: customCanon,
        }),
      });
      setShowCustomTrModal(false);
      setCustomCode("");
      setCustomName("");
      setFeedback(t.common.save);
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao cadastrar tradução.");
    } finally {
      setSavingTr(false);
    }
  };

  return (
    <AppShell
      title={t.nav.diary}
      subtitle={t.dashboard.byTranslationTitle}
    >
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
          {error && <ErrorBanner message={error} onRetry={loadHistory} />}

          {feedback && (
            <div
              role="status"
              className="rounded-xl border border-[#3E5C45] bg-[#E3ECE4] p-3.5 text-sm font-semibold text-[#2B4330]"
            >
              {feedback}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8CEB8] pb-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTab("historico")}
                className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
                  tab === "historico"
                    ? "bg-[#3E5C45] text-[#FAF7EE]"
                    : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
                }`}
              >
                {t.nav.diary} ({pagination?.totalItems ?? logs.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("traducoes")}
                className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
                  tab === "traducoes"
                    ? "bg-[#6E4F3A] text-[#FAF7EE]"
                    : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
                }`}
              >
                {t.dashboard.detailTranslations} ({translationDetails.length})
              </button>
            </div>

            {tab === "traducoes" && (
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/conta"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#3E5C45] bg-[#E3ECE4] px-3.5 text-xs font-semibold text-[#2B4330]"
                >
                  <Star
                    className="h-3.5 w-3.5 fill-[#3E5C45] text-[#3E5C45]"
                    aria-hidden="true"
                  />
                  <span>
                    {t.common.favoritesLabel} ({favoriteIds.length})
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setShowCustomTrModal(true)}
                  className="min-h-[44px] rounded-lg border border-[#6E4F3A] bg-[#FAF7EE] px-3.5 text-xs font-semibold text-[#6E4F3A] hover:bg-[#ECE3D8]"
                >
                  + Custom
                </button>
              </div>
            )}
          </div>

          {tab === "historico" ? (
            <div className="space-y-4">
              <div className="grid gap-3 rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="hist-tr"
                    className="mb-1 block text-xs font-semibold text-[#5C5145]"
                  >
                    {t.todayPage.translationRead}
                  </label>
                  <TranslationSelect
                    id="hist-tr"
                    translations={allTranslations}
                    favoriteIds={favoriteIds}
                    value={filterTranslationId}
                    onChange={(val) => {
                      setFilterTranslationId(val);
                      setPage(1);
                    }}
                    includeEmptyOption
                    emptyLabel={t.common.allTranslations}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="hist-mood"
                    className="mb-1 block text-xs font-semibold text-[#5C5145]"
                  >
                    Humor
                  </label>
                  <select
                    id="hist-mood"
                    value={filterMood}
                    onChange={(e) => {
                      setFilterMood(e.target.value);
                      setPage(1);
                    }}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-3 text-sm"
                  >
                    <option value="">Todos</option>
                    {MOOD_OPTIONS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {t.moods?.[m.value]?.label ?? m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {logs.length === 0 ? (
                <EmptyPaperState
                  title={t.todayPage.noPendingTitle}
                  description={t.dashboard.noTranslationsDesc}
                  action={
                    <Link
                      href="/hoje"
                      className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-4 text-sm font-semibold text-[#FAF7EE]"
                    >
                      {t.dashboard.logReading}
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {logs.map((log) => (
                    <article
                      key={log.id}
                      className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-4"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                              {log.reference}
                            </h3>
                            <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5 text-xs font-semibold text-[#6E4F3A]">
                              {log.translationCode}
                            </span>
                            {log.mood && (
                              <span className="rounded border border-[#B7CEBC] bg-[#E3ECE4] px-2 py-0.5 text-xs font-semibold text-[#2B4330]">
                                {t.moods?.[log.mood]?.label ?? log.mood}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#5C5145]">
                            {formatDate(log.readDate)}
                            {log.planTitle ? ` | ${log.planTitle}` : ""}
                          </p>
                          {log.comment && (
                            <p className="mt-2 rounded-lg bg-[#EFE9DA] p-3 text-sm text-[#2A231C]">
                              {log.comment}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditTarget(log);
                              setEditMood(log.mood);
                              setEditComment(log.comment ?? "");
                            }}
                            className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-3 text-xs font-semibold text-[#2A231C]"
                          >
                            {t.common.edit}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLog(log.id)}
                            className="min-h-[44px] rounded-lg border border-[#C6938E] bg-[#F6E3E1] px-3 text-xs font-semibold text-[#6B2520]"
                          >
                            {t.common.delete}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}

                  {pagination && (
                    <PaginationControls
                      page={pagination.page}
                      totalPages={pagination.totalPages}
                      totalItems={pagination.totalItems}
                      pageSize={pagination.pageSize}
                      onPageChange={(next) => {
                        setPage(next);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          ) : translationDetails.length === 0 ? (
            <EmptyPaperState
              title={t.dashboard.noTranslationsTitle}
              description={t.dashboard.noTranslationsDesc}
            />
          ) : (
            <div className="space-y-4">
              {pagedTranslations.items.map((tr) => {
                const expanded = expandedTranslationId === tr.translationId;
                const isFav = favoriteIds.includes(tr.translationId);
                return (
                  <article
                    key={tr.translationId}
                    className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="font-serif-editorial text-xl font-semibold text-[#2A231C]">
                          {tr.code} - {tr.name}
                        </h2>
                        <p className="text-xs text-[#5C5145]">
                          {tr.totalBooks} {t.common.books} ({tr.totalChapters} {t.common.chapters})
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleFavorite(tr.translationId)}
                          aria-pressed={isFav}
                          aria-label={t.common.onlyFavorites}
                          title={t.common.onlyFavorites}
                          className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border px-3 text-xs font-semibold ${
                            isFav
                              ? "border-[#3E5C45] bg-[#E3ECE4] text-[#2B4330]"
                              : "border-[#BFB297] bg-[#EFE9DA] text-[#5C5145]"
                          }`}
                        >
                          <Star
                            className={
                              isFav
                                ? "h-4 w-4 fill-[#3E5C45] text-[#3E5C45]"
                                : "h-4 w-4 text-[#6E4F3A]"
                            }
                            aria-hidden="true"
                          />
                        </button>
                        <span className="font-serif-editorial text-2xl font-semibold text-[#6E4F3A] tabular-nums">
                          {tr.percentage}%
                        </span>
                      </div>
                    </div>

                    <div className="mt-3">
                      <ProgressBar percentage={tr.percentage} tone="brown" />
                      <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-xs text-[#5C5145] tabular-nums">
                        <span>
                          {tr.chaptersRead}/{tr.totalChapters} {t.common.chapters}
                        </span>
                        <span>
                          {tr.booksCompleted}/{tr.totalBooks} {t.common.books}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 rounded-lg bg-[#EFE9DA] p-3.5 text-sm">
                      <p className="font-semibold text-[#2A231C]">
                        {t.dashboard.completedInTranslation} ({tr.completedPlans.length})
                      </p>
                      {tr.completedPlans.length > 0 ? (
                        <ul className="mt-1.5 space-y-1 text-xs text-[#5C5145]">
                          {tr.completedPlans.map((cp) => (
                            <li key={cp.enrollmentId}>
                              {cp.planTitle}{" "}
                              {cp.completedAt ? `(${formatDate(cp.completedAt)})` : ""}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-xs text-[#5C5145]">
                          {t.dashboard.noneCompletedInTranslation}
                        </p>
                      )}
                    </div>

                    {tr.bookBreakdown && (
                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTranslationId(expanded ? null : tr.translationId)
                          }
                          className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-xs font-semibold text-[#2A231C]"
                        >
                          {expanded ? t.common.close : `${tr.totalBooks} ${t.common.books}`}
                        </button>

                        {expanded && (
                          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                            {tr.bookBreakdown.map((b) => (
                              <div
                                key={b.bookId}
                                className={`rounded-lg border p-2.5 text-xs ${
                                  b.percentage >= 100
                                    ? "border-[#3E5C45] bg-[#E3ECE4]"
                                    : b.chaptersRead > 0
                                      ? "border-[#BFB297] bg-[#EFE9DA]"
                                      : "border-[#E6DEC9] bg-[#F5F0E4]"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="truncate font-semibold text-[#2A231C]">
                                    {getBookName(b.bookId, b.bookName)}
                                  </span>
                                  <span className="tabular-nums text-[#5C5145]">
                                    {b.chaptersRead}/{b.totalChapters}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}

              <PaginationControls
                page={pagedTranslations.pagination.page}
                totalPages={pagedTranslations.pagination.totalPages}
                totalItems={pagedTranslations.pagination.totalItems}
                pageSize={pagedTranslations.pagination.pageSize}
                onPageChange={(next) => {
                  setTranslationsPage(next);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Edit Log Modal */}
      <ModalDialog
        open={Boolean(editTarget)}
        title={editTarget ? `${t.common.edit}: ${editTarget.reference}` : t.common.edit}
        onClose={() => setEditTarget(null)}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold text-[#2A231C]">
              {t.todayPage.moodPrompt}
            </p>
            <MoodSelector value={editMood} onChange={setEditMood} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2A231C]">
              {t.todayPage.commentPrompt}
            </label>
            <textarea
              rows={4}
              value={editComment}
              onChange={(e) => setEditComment(e.target.value)}
              className="w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="min-h-[44px] rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE]"
            >
              {savingEdit ? t.common.saving : t.common.save}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Custom Translation Modal */}
      <ModalDialog
        open={showCustomTrModal}
        title="Adicionar tradução personalizada"
        onClose={() => setShowCustomTrModal(false)}
      >
        <form onSubmit={handleCreateCustomTranslation} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2A231C]">
              Sigla
            </label>
            <input
              type="text"
              required
              maxLength={12}
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm uppercase"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2A231C]">
              Nome
            </label>
            <input
              type="text"
              required
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2A231C]">
              Cânon
            </label>
            <select
              value={customCanon}
              onChange={(e) => setCustomCanon(e.target.value as CanonType)}
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
            >
              <option value="protestant_66">{t.common.books66}</option>
              <option value="catholic_73">{t.common.books73}</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCustomTrModal(false)}
              className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={savingTr}
              className="min-h-[44px] rounded-lg bg-[#6E4F3A] px-5 text-sm font-semibold text-[#FAF7EE]"
            >
              {savingTr ? t.common.saving : t.common.save}
            </button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}

export default function DiaryAndTranslationsPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Bible Marathon">
          <LoadingPaper />
        </AppShell>
      }
    >
      <DiaryAndTranslationsContent />
    </Suspense>
  );
}
