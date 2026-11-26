"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
  getBookChaptersForCanon,
  isBookInCanon,
  type BibleBook,
  type BibleTranslation,
  type CanonType,
} from "@/domain/entities/bible";
import type { PlanMode } from "@/domain/entities/reading-plan";
import { formatBibleReference } from "@/domain/value-objects/bible-reference";
import { addDaysIso } from "@/domain/value-objects/date-utils";
import { paginateArray } from "@/domain/value-objects/pagination";
import { AppShell } from "@/presentation/components/app-shell";
import { TranslationSelect } from "@/presentation/components/translation-select";
import {
  EmptyPaperState,
  ErrorBanner,
  LoadingPaper,
  PaginationControls,
} from "@/presentation/components/ui-primitives";
import { useAuth } from "@/presentation/context/auth-context";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch, getTodayClientIso } from "@/presentation/lib/api-client";

interface DraftCustomItem {
  key: string;
  dayNumber: number;
  bookId: string;
  chapterStart: number;
  chapterEnd: number;
  verseStart: number | null;
  verseEnd: number | null;
}

export default function NewPlanPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const { t, getBookName, formatDate } = useI18n();
  const [books, setBooks] = useState<BibleBook[]>([]);
  const [translations, setTranslations] = useState<BibleTranslation[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Plan base metadata
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mode, setMode] = useState<PlanMode>("by_books");
  const [canonScope, setCanonScope] = useState<CanonType>("protestant_66");
  const [isPublic, setIsPublic] = useState(false);
  const [isDated, setIsDated] = useState(true);
  const [splitChaptersIndividually, setSplitChaptersIndividually] = useState(false);
  const [scheduleMetric, setScheduleMetric] = useState<"total_days" | "chapters_per_day">("total_days");
  const [totalDays, setTotalDays] = useState(365);
  const [chaptersPerDay, setChaptersPerDay] = useState(3);

  // Auto-enroll options
  const [startImmediately, setStartImmediately] = useState(true);
  const [enrollTranslationId, setEnrollTranslationId] = useState("");
  const [enrollStartDate, setEnrollStartDate] = useState(getTodayClientIso());

  // Mode 1: by_books ordered book IDs
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);
  const [booksPage, setBooksPage] = useState(1);

  // Mode 2: interleaved tracks
  const [tracks, setTracks] = useState<string[][]>([[], []]);

  // Mode 3: by_chapters custom items
  const [customItems, setCustomItems] = useState<DraftCustomItem[]>([]);
  const [customPage, setCustomPage] = useState(1);
  const [newItemDay, setNewItemDay] = useState(1);
  const [newItemBookId, setNewItemBookId] = useState("gen");
  const [newItemChStart, setNewItemChStart] = useState(1);
  const [newItemChEnd, setNewItemChEnd] = useState(1);
  const [newItemVStart, setNewItemVStart] = useState("");
  const [newItemVEnd, setNewItemVEnd] = useState("");

  useEffect(() => {
    Promise.all([
      apiFetch<{ books: BibleBook[] }>("/api/bible/books", { requireAuth: false }),
      apiFetch<{ translations: BibleTranslation[]; favoriteIds: string[] }>(
        "/api/translations",
        { requireAuth: false },
      ),
    ])
      .then(([bRes, tRes]) => {
        setBooks(bRes.books);
        setTranslations(tRes.translations);
        setFavoriteIds(tRes.favoriteIds ?? []);
        const protIds = bRes.books
          .filter((b) => b.chaptersProtestant > 0)
          .map((b) => b.id);
        setSelectedBookIds(protIds);
        setTracks([
          bRes.books.filter((b) => b.testament === "old" && b.id !== "psa").map((b) => b.id),
          bRes.books.filter((b) => b.testament === "new" || b.id === "psa").map((b) => b.id),
        ]);
        setEnrollTranslationId(
          profile?.defaultTranslationId ||
            tRes.favoriteIds?.[0] ||
            tRes.translations[0]?.id ||
            "",
        );
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Erro ao carregar livros.");
      })
      .finally(() => setLoading(false));
  }, [profile?.defaultTranslationId]);

  const canonBooks = useMemo(
    () => books.filter((b) => isBookInCanon(b, canonScope)),
    [books, canonScope],
  );

  const bookMap = useMemo(
    () => new Map(books.map((b) => [b.id, b])),
    [books],
  );

  const applyBookPreset = (preset: "canonical" | "nt_first" | "nt_only" | "gospels") => {
    if (preset === "canonical") {
      setSelectedBookIds(canonBooks.map((b) => b.id));
    } else if (preset === "nt_first") {
      const nt = canonBooks.filter((b) => b.testament === "new").map((b) => b.id);
      const rest = canonBooks.filter((b) => b.testament !== "new").map((b) => b.id);
      setSelectedBookIds([...nt, ...rest]);
    } else if (preset === "nt_only") {
      setSelectedBookIds(
        canonBooks.filter((b) => b.testament === "new").map((b) => b.id),
      );
    } else {
      setSelectedBookIds(["mat", "mrk", "luk", "jhn"]);
    }
  };

  const toggleBookSelection = (bookId: string) => {
    setSelectedBookIds((prev) =>
      prev.includes(bookId) ? prev.filter((id) => id !== bookId) : [...prev, bookId],
    );
  };

  const moveBook = (index: number, direction: -1 | 1) => {
    setSelectedBookIds((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const toggleBookInTrack = (trackIndex: number, bookId: string) => {
    setTracks((prev) =>
      prev.map((track, idx) => {
        if (idx !== trackIndex) return track;
        return track.includes(bookId)
          ? track.filter((id) => id !== bookId)
          : [...track, bookId];
      }),
    );
  };

  const selectedCustomBook = bookMap.get(newItemBookId) ?? canonBooks[0];
  const maxCustomChapters = selectedCustomBook
    ? getBookChaptersForCanon(selectedCustomBook, canonScope)
    : 50;

  const handleAddCustomItem = (splitEachChapter: boolean) => {
    if (!selectedCustomBook) return;
    const chStart = Math.max(1, Math.min(maxCustomChapters, newItemChStart));
    const chEnd = Math.max(chStart, Math.min(maxCustomChapters, newItemChEnd));
    const vStart = newItemVStart ? Math.max(1, Number(newItemVStart)) : null;
    const vEnd = newItemVEnd ? Math.max(vStart ?? 1, Number(newItemVEnd)) : null;

    const targetDay = isDated ? Math.max(1, newItemDay) : 1;

    if (splitEachChapter && !vStart && !vEnd && chEnd >= chStart) {
      const generated: DraftCustomItem[] = [];
      for (let ch = chStart; ch <= chEnd; ch++) {
        generated.push({
          key: `${Date.now()}-${ch}-${Math.random().toString(36).slice(2, 7)}`,
          dayNumber: targetDay,
          bookId: selectedCustomBook.id,
          chapterStart: ch,
          chapterEnd: ch,
          verseStart: null,
          verseEnd: null,
        });
      }
      setCustomItems((prev) => [...prev, ...generated]);
    } else {
      setCustomItems((prev) => [
        ...prev,
        {
          key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          dayNumber: targetDay,
          bookId: selectedCustomBook.id,
          chapterStart: chStart,
          chapterEnd: chEnd,
          verseStart: vStart,
          verseEnd: vEnd,
        },
      ]);
    }
    setNewItemVStart("");
    setNewItemVEnd("");
  };

  // Group custom items visually by Day so multi-step days are easy to review
  const groupedCustomItems = useMemo(() => {
    const groups = new Map<number, DraftCustomItem[]>();
    for (const item of customItems) {
      const dayKey = isDated ? item.dayNumber : 0;
      const arr = groups.get(dayKey) ?? [];
      arr.push(item);
      groups.set(dayKey, arr);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  }, [customItems, isDated]);

  const pagedCanonBooks = useMemo(
    () => paginateArray(canonBooks, booksPage, 24),
    [canonBooks, booksPage],
  );

  const pagedCustomGroups = useMemo(
    () => paginateArray(groupedCustomItems, customPage, 8),
    [groupedCustomItems, customPage],
  );

  // Forecast preview calculation
  const previewSummary = useMemo(() => {
    if (mode === "by_books") {
      const totalCh = selectedBookIds.reduce((sum, id) => {
        const b = bookMap.get(id);
        return sum + (b ? getBookChaptersForCanon(b, canonScope) : 0);
      }, 0);
      if (!isDated) {
        return {
          totalChapters: totalCh,
          estimatedDays: totalCh,
          projectedEndDate: addDaysIso(enrollStartDate, Math.max(0, totalCh - 1)),
        };
      }
      const days =
        scheduleMetric === "total_days"
          ? Math.min(totalDays, Math.max(1, totalCh))
          : Math.max(1, Math.ceil(totalCh / Math.max(1, chaptersPerDay)));
      return {
        totalChapters: totalCh,
        estimatedDays: days,
        projectedEndDate: addDaysIso(enrollStartDate, Math.max(0, days - 1)),
      };
    }

    if (mode === "interleaved") {
      const trackTotals = tracks.map((tItem) =>
        tItem.reduce((sum, id) => {
          const b = bookMap.get(id);
          return sum + (b ? getBookChaptersForCanon(b, canonScope) : 0);
        }, 0),
      );
      const totalCh = trackTotals.reduce((a, b) => a + b, 0);
      const maxTrack = Math.max(1, ...trackTotals);
      const days = isDated ? Math.max(1, totalDays) : maxTrack;
      return {
        totalChapters: totalCh,
        estimatedDays: days,
        projectedEndDate: addDaysIso(enrollStartDate, Math.max(0, days - 1)),
      };
    }

    const totalCh = customItems.reduce(
      (sum, i) => sum + (i.chapterEnd - i.chapterStart + 1),
      0,
    );
    const maxDay = isDated
      ? customItems.reduce((m, i) => Math.max(m, i.dayNumber), 1)
      : Math.max(1, customItems.length);
    return {
      totalChapters: totalCh,
      estimatedDays: maxDay,
      projectedEndDate: addDaysIso(enrollStartDate, Math.max(0, maxDay - 1)),
    };
  }, [
    mode,
    selectedBookIds,
    tracks,
    customItems,
    bookMap,
    canonScope,
    isDated,
    scheduleMetric,
    totalDays,
    chaptersPerDay,
    enrollStartDate,
  ]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        mode,
        canonScope,
        isPublic,
        isDated,
        splitChaptersIndividually,
        ...(startImmediately && enrollTranslationId
          ? {
              autoEnroll: {
                translationId: enrollTranslationId,
                startDate: enrollStartDate,
              },
            }
          : {}),
      };

      if (mode === "by_books") {
        payload.bookIds = selectedBookIds;
        if (isDated) {
          if (scheduleMetric === "total_days") {
            payload.totalDays = totalDays;
          } else {
            payload.chaptersPerDay = chaptersPerDay;
          }
        } else {
          payload.chaptersPerDay = chaptersPerDay;
        }
      } else if (mode === "interleaved") {
        payload.tracks = tracks.filter((tr) => tr.length > 0);
        if (isDated) {
          payload.totalDays = totalDays;
        }
      } else {
        payload.customItems = customItems.map((ci) => ({
          dayNumber: isDated ? ci.dayNumber : null,
          bookId: ci.bookId,
          chapterStart: ci.chapterStart,
          chapterEnd: ci.chapterEnd,
          verseStart: ci.verseStart,
          verseEnd: ci.verseEnd,
        }));
      }

      const res = await apiFetch<{ plan: { id: string }; enrollmentId: string | null }>(
        "/api/plans",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );

      if (res.enrollmentId) {
        router.push(`/planos/${res.plan.id}?enrollment=${res.enrollmentId}`);
      } else {
        router.push(`/planos/${res.plan.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar plano.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title={t.plansPage.createPlan}
      subtitle="Monte sua sequência por livros, intercale livros paralelos ou agrupe múltiplos capítulos no mesmo dia."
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
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && <ErrorBanner message={error} />}

          {/* 1. Basic Metadata */}
          <section className="space-y-4 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5">
            <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
              1. Informações do plano
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="plan-title"
                  className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                >
                  Título do plano
                </label>
                <input
                  id="plan-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Evangelhos e Salmos em 90 dias"
                  className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-sm text-[#2A231C]"
                />
              </div>

              <div>
                <label
                  htmlFor="plan-canon"
                  className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                >
                  Cânon bíblico base
                </label>
                <select
                  id="plan-canon"
                  value={canonScope}
                  onChange={(e) => {
                    const nextCanon = e.target.value as CanonType;
                    setCanonScope(nextCanon);
                    setBooksPage(1);
                    const allowedIds = new Set(
                      books
                        .filter((b) => isBookInCanon(b, nextCanon))
                        .map((b) => b.id),
                    );
                    setSelectedBookIds((prev) => prev.filter((id) => allowedIds.has(id)));
                  }}
                  className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
                >
                  <option value="protestant_66">{t.common.books66}</option>
                  <option value="catholic_73">{t.common.books73}</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="plan-desc"
                className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
              >
                Descrição (opcional)
              </label>
              <textarea
                id="plan-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] p-3 text-sm text-[#2A231C]"
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border border-[#D8CEB8] bg-[#EFE9DA] px-3.5 py-2">
                <input
                  type="checkbox"
                  checked={isDated}
                  onChange={(e) => setIsDated(e.target.checked)}
                  className="h-4 w-4 accent-[#3E5C45]"
                />
                <span className="text-sm font-medium text-[#2A231C]">
                  Dividir por dias (com calendário e recálculo)
                </span>
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border border-[#D8CEB8] bg-[#EFE9DA] px-3.5 py-2">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="h-4 w-4 accent-[#3E5C45]"
                />
                <span className="text-sm font-medium text-[#2A231C]">
                  Deixar público para outros leitores usarem
                </span>
              </label>
            </div>
          </section>

          {/* 2. Mode Selection */}
          <section className="space-y-4 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5">
            <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
              2. Formato de organização
            </h2>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  id: "by_books" as const,
                  label: t.planModes.by_books,
                  desc: "Escolha os livros e a ordem exata em que quer lê-los.",
                },
                {
                  id: "interleaved" as const,
                  label: t.planModes.interleaved,
                  desc: "Combine 2 ou mais blocos (ex: AT + Salmos + NT) no mesmo dia.",
                },
                {
                  id: "by_chapters" as const,
                  label: t.planModes.by_chapters,
                  desc: "Agrupe múltiplos capítulos ou versículos no mesmo dia.",
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`min-h-[44px] rounded-xl border p-3.5 text-left transition-colors ${
                    mode === opt.id
                      ? "border-[#3E5C45] bg-[#E3ECE4] text-[#2A231C]"
                      : "border-[#D8CEB8] bg-[#F5F0E4] text-[#5C5145] hover:bg-[#EFE9DA]"
                  }`}
                >
                  <p className="text-sm font-semibold text-[#2A231C]">{opt.label}</p>
                  <p className="mt-1 text-xs">{opt.desc}</p>
                </button>
              ))}
            </div>

            {(mode === "by_books" || mode === "interleaved") && (
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border border-[#D8CEB8] bg-[#EFE9DA] p-3">
                <input
                  type="checkbox"
                  checked={splitChaptersIndividually}
                  onChange={(e) => setSplitChaptersIndividually(e.target.checked)}
                  className="h-4 w-4 accent-[#3E5C45]"
                />
                <span className="text-sm text-[#2A231C]">
                  Separar cada capítulo como uma etapa individual para check no mesmo dia (ex: Dia 1: Gênesis 1, Gênesis 2 e Gênesis 3)
                </span>
              </label>
            )}

            {mode === "by_books" && (
              <div className="space-y-4 border-t border-[#E6DEC9] pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  {isDated ? (
                    <>
                      <div>
                        <label
                          htmlFor="metric-type"
                          className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                        >
                          Como dividir os dias
                        </label>
                        <select
                          id="metric-type"
                          value={scheduleMetric}
                          onChange={(e) =>
                            setScheduleMetric(
                              e.target.value as "total_days" | "chapters_per_day",
                            )
                          }
                          className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
                        >
                          <option value="total_days">Definir total de dias</option>
                          <option value="chapters_per_day">Definir capítulos por dia</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="metric-val"
                          className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                        >
                          {scheduleMetric === "total_days"
                            ? "Número de dias"
                            : "Capítulos por dia"}
                        </label>
                        <input
                          id="metric-val"
                          type="number"
                          min={1}
                          max={scheduleMetric === "total_days" ? 3650 : 100}
                          value={
                            scheduleMetric === "total_days" ? totalDays : chaptersPerDay
                          }
                          onChange={(e) => {
                            const v = Math.max(1, Number(e.target.value) || 1);
                            if (scheduleMetric === "total_days") setTotalDays(v);
                            else setChaptersPerDay(v);
                          }}
                          className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
                        />
                      </div>
                    </>
                  ) : (
                    <div>
                      <label
                        htmlFor="free-step-ch"
                        className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                      >
                        Capítulos por etapa (ritmo livre)
                      </label>
                      <input
                        id="free-step-ch"
                        type="number"
                        min={1}
                        max={50}
                        value={chaptersPerDay}
                        onChange={(e) =>
                          setChaptersPerDay(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyBookPreset("canonical")}
                    className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-3 text-xs font-semibold text-[#2A231C]"
                  >
                    Todos (Ordem Canônica)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBookPreset("nt_first")}
                    className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-3 text-xs font-semibold text-[#2A231C]"
                  >
                    NT primeiro, depois AT
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBookPreset("nt_only")}
                    className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-3 text-xs font-semibold text-[#2A231C]"
                  >
                    Apenas Novo Testamento
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBookPreset("gospels")}
                    className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-3 text-xs font-semibold text-[#2A231C]"
                  >
                    Apenas Evangelhos
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBookIds([])}
                    className="min-h-[44px] rounded-lg border border-[#C6938E] bg-[#F6E3E1] px-3 text-xs font-semibold text-[#6B2520]"
                  >
                    Limpar seleção
                  </button>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#5C5145]">
                      Livros disponíveis ({canonBooks.length}):
                    </p>
                    <div className="rounded-lg border border-[#D8CEB8] bg-[#F5F0E4] p-2">
                      <div className="grid grid-cols-2 gap-1.5">
                        {pagedCanonBooks.items.map((b) => {
                          const checked = selectedBookIds.includes(b.id);
                          return (
                            <label
                              key={b.id}
                              className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-2.5 text-xs ${
                                checked
                                  ? "bg-[#E3ECE4] font-semibold text-[#2B4330]"
                                  : "text-[#2A231C] hover:bg-[#EFE9DA]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleBookSelection(b.id)}
                                className="h-4 w-4 accent-[#3E5C45]"
                              />
                              <span className="truncate">{getBookName(b.id, b.name)}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                    <PaginationControls
                      page={pagedCanonBooks.pagination.page}
                      totalPages={pagedCanonBooks.pagination.totalPages}
                      totalItems={pagedCanonBooks.pagination.totalItems}
                      pageSize={pagedCanonBooks.pagination.pageSize}
                      onPageChange={setBooksPage}
                    />
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-[#5C5145]">
                      Ordem de leitura ({selectedBookIds.length}):
                    </p>
                    <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-[#D8CEB8] bg-[#F5F0E4] p-2">
                      {selectedBookIds.length === 0 ? (
                        <p className="p-3 text-xs text-[#5C5145]">
                          Nenhum livro selecionado ainda.
                        </p>
                      ) : (
                        selectedBookIds.map((id, idx) => {
                          const b = bookMap.get(id);
                          if (!b) return null;
                          return (
                            <div
                              key={id}
                              className="flex items-center justify-between gap-2 rounded-lg border border-[#E6DEC9] bg-[#FAF7EE] px-2.5 py-1.5 text-xs"
                            >
                              <span className="font-medium text-[#2A231C]">
                                {idx + 1}. {getBookName(b.id, b.name)} (
                                {getBookChaptersForCanon(b, canonScope)})
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Mover ${b.name} para cima`}
                                  onClick={() => moveBook(idx, -1)}
                                  disabled={idx === 0}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#D8CEB8] bg-[#EFE9DA] disabled:opacity-40"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Mover ${b.name} para baixo`}
                                  onClick={() => moveBook(idx, 1)}
                                  disabled={idx === selectedBookIds.length - 1}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#D8CEB8] bg-[#EFE9DA] disabled:opacity-40"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {mode === "interleaved" && (
              <div className="space-y-4 border-t border-[#E6DEC9] pt-4">
                {isDated && (
                  <div className="max-w-xs">
                    <label
                      htmlFor="interleaved-days"
                      className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                    >
                      Total de dias do plano
                    </label>
                    <input
                      id="interleaved-days"
                      type="number"
                      min={1}
                      max={3650}
                      value={totalDays}
                      onChange={(e) => setTotalDays(Math.max(1, Number(e.target.value) || 1))}
                      className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#2A231C]">
                    Trilhas paralelas (lidas juntas a cada etapa)
                  </p>
                  <button
                    type="button"
                    onClick={() => setTracks((prev) => [...prev, []])}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#3E5C45] bg-[#E3ECE4] px-3 text-xs font-semibold text-[#2B4330]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Adicionar trilha</span>
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {tracks.map((track, tIdx) => (
                    <div
                      key={tIdx}
                      className="rounded-xl border border-[#D8CEB8] bg-[#F5F0E4] p-3.5"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#2A231C]">
                          Trilha {tIdx + 1} ({track.length} {t.common.books})
                        </span>
                        {tracks.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setTracks((prev) => prev.filter((_, i) => i !== tIdx))
                            }
                            className="text-xs font-semibold text-[#8E3B36] hover:underline"
                          >
                            Remover trilha
                          </button>
                        )}
                      </div>
                      <div className="grid max-h-56 grid-cols-2 gap-1 overflow-y-auto">
                        {canonBooks.map((b) => {
                          const checked = track.includes(b.id);
                          return (
                            <label
                              key={b.id}
                              className={`flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded px-2 text-xs ${
                                checked
                                  ? "bg-[#E3ECE4] font-semibold text-[#2B4330]"
                                  : "text-[#2A231C] hover:bg-[#EFE9DA]"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleBookInTrack(tIdx, b.id)}
                                className="h-4 w-4 accent-[#3E5C45]"
                              />
                              <span className="truncate">{getBookName(b.id, b.name)}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mode === "by_chapters" && (
              <div className="space-y-4 border-t border-[#E6DEC9] pt-4">
                <div className="space-y-3 rounded-xl border border-[#D8CEB8] bg-[#F5F0E4] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#2A231C]">
                      Adicionar passagens (agrupe várias etapas no mesmo dia)
                    </p>
                    {isDated && (
                      <button
                        type="button"
                        onClick={() => setNewItemDay((d) => d + 1)}
                        className="min-h-[36px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-3 text-xs font-semibold text-[#2A231C]"
                      >
                        + Avançar para Dia {newItemDay + 1}
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {isDated && (
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#5C5145]">
                          {t.common.day}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={newItemDay}
                          onChange={(e) => setNewItemDay(Math.max(1, Number(e.target.value) || 1))}
                          className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-2.5 text-sm"
                        />
                      </div>
                    )}
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#5C5145]">
                        {t.todayPage.bookLabel}
                      </label>
                      <select
                        value={newItemBookId}
                        onChange={(e) => {
                          setNewItemBookId(e.target.value);
                          setNewItemChStart(1);
                          setNewItemChEnd(1);
                        }}
                        className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-2.5 text-sm"
                      >
                        {canonBooks.map((b) => (
                          <option key={b.id} value={b.id}>
                            {getBookName(b.id, b.name)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#5C5145]">
                        Cap. ini. (1-{maxCustomChapters})
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={maxCustomChapters}
                        value={newItemChStart}
                        onChange={(e) => {
                          const v = Math.max(
                            1,
                            Math.min(maxCustomChapters, Number(e.target.value) || 1),
                          );
                          setNewItemChStart(v);
                          if (newItemChEnd < v) setNewItemChEnd(v);
                        }}
                        className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#5C5145]">
                        Cap. fim
                      </label>
                      <input
                        type="number"
                        min={newItemChStart}
                        max={maxCustomChapters}
                        value={newItemChEnd}
                        onChange={(e) =>
                          setNewItemChEnd(
                            Math.max(
                              newItemChStart,
                              Math.min(maxCustomChapters, Number(e.target.value) || newItemChStart),
                            ),
                          )
                        }
                        className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-2.5 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#5C5145]">
                          Vers. ini.
                        </label>
                        <input
                          type="number"
                          min={1}
                          placeholder="-"
                          value={newItemVStart}
                          onChange={(e) => setNewItemVStart(e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-[#5C5145]">
                          Vers. fim
                        </label>
                        <input
                          type="number"
                          min={1}
                          placeholder="-"
                          value={newItemVEnd}
                          onChange={(e) => setNewItemVEnd(e.target.value)}
                          className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-2 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddCustomItem(false)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#6E4F3A] px-4 text-xs font-semibold text-[#FAF7EE] hover:bg-[#573E2D]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Adicionar como 1 etapa</span>
                    </button>

                    {newItemChEnd > newItemChStart && !newItemVStart && !newItemVEnd && (
                      <button
                        type="button"
                        onClick={() => handleAddCustomItem(true)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#3E5C45] bg-[#E3ECE4] px-4 text-xs font-semibold text-[#2B4330] hover:bg-[#D5E4D7]"
                      >
                        <Plus className="h-4 w-4" />
                        <span>
                          Adicionar {newItemChEnd - newItemChStart + 1} capítulos separados no mesmo dia
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {groupedCustomItems.length === 0 ? (
                  <p className="text-sm text-[#5C5145]">
                    Nenhuma passagem adicionada ainda. Você pode adicionar múltiplos capítulos e livros diferentes no mesmo dia (cada um com seu próprio check).
                  </p>
                ) : (
                  <div className="space-y-3">
                    {pagedCustomGroups.items.map(([dayNum, dayItems]) => (
                      <div
                        key={dayNum}
                        className="rounded-xl border border-[#D8CEB8] bg-[#F5F0E4] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between border-b border-[#E6DEC9] pb-1.5 text-xs font-semibold text-[#6E4F3A]">
                          <span>
                            {isDated ? `${t.common.day} ${dayNum}` : t.statuses.flexible}
                          </span>
                          <span>
                            {dayItems.length} {t.common.steps}
                          </span>
                        </div>
                        <ul className="space-y-1.5">
                          {dayItems.map((ci) => {
                            const b = bookMap.get(ci.bookId);
                            const ref = formatBibleReference(
                              b ? getBookName(b.id, b.name) : ci.bookId,
                              ci.chapterStart,
                              ci.chapterEnd,
                              ci.verseStart,
                              ci.verseEnd,
                            );
                            return (
                              <li
                                key={ci.key}
                                className="flex items-center justify-between gap-2 rounded-lg border border-[#E6DEC9] bg-[#FAF7EE] px-3 py-2 text-sm"
                              >
                                <span className="font-semibold text-[#2A231C]">{ref}</span>
                                <button
                                  type="button"
                                  aria-label={`Remover ${ref}`}
                                  onClick={() =>
                                    setCustomItems((prev) =>
                                      prev.filter((item) => item.key !== ci.key),
                                    )
                                  }
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#C6938E] bg-[#F6E3E1] text-[#6B2520]"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                    <PaginationControls
                      page={pagedCustomGroups.pagination.page}
                      totalPages={pagedCustomGroups.pagination.totalPages}
                      totalItems={pagedCustomGroups.pagination.totalItems}
                      pageSize={pagedCustomGroups.pagination.pageSize}
                      onPageChange={setCustomPage}
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 3. Start & Forecast Preview */}
          <section className="space-y-4 rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-5">
            <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
              3. {t.dashboard.completionForecast}
            </h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-[#D8CEB8] bg-[#FAF7EE] p-3">
                <p className="text-xs text-[#5C5145]">{t.common.chapters}</p>
                <p className="mt-1 font-serif-editorial text-xl font-semibold text-[#2A231C] tabular-nums">
                  {previewSummary.totalChapters}
                </p>
              </div>
              <div className="rounded-lg border border-[#D8CEB8] bg-[#FAF7EE] p-3">
                <p className="text-xs text-[#5C5145]">{t.common.days}</p>
                <p className="mt-1 font-serif-editorial text-xl font-semibold text-[#2A231C] tabular-nums">
                  {previewSummary.estimatedDays}
                </p>
              </div>
              <div className="rounded-lg border border-[#D8CEB8] bg-[#FAF7EE] p-3">
                <p className="text-xs text-[#5C5145]">{t.dashboard.completionForecast}</p>
                <p className="mt-1 font-serif-editorial text-xl font-semibold text-[#3E5C45] tabular-nums">
                  {formatDate(previewSummary.projectedEndDate)}
                </p>
              </div>
            </div>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 pt-1">
              <input
                type="checkbox"
                checked={startImmediately}
                onChange={(e) => setStartImmediately(e.target.checked)}
                className="h-4 w-4 accent-[#3E5C45]"
              />
              <span className="text-sm font-semibold text-[#2A231C]">
                Já iniciar este plano na minha conta após salvar
              </span>
            </label>

            {startImmediately && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="start-translation"
                    className="mb-1 block text-xs font-semibold text-[#5C5145]"
                  >
                    {t.todayPage.translationRead}
                  </label>
                  <TranslationSelect
                    id="start-translation"
                    translations={translations}
                    favoriteIds={favoriteIds}
                    value={enrollTranslationId}
                    onChange={setEnrollTranslationId}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-3 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="start-date"
                    className="mb-1 block text-xs font-semibold text-[#5C5145]"
                  >
                    {t.todayPage.readDate}
                  </label>
                  <input
                    id="start-date"
                    type="date"
                    value={enrollStartDate}
                    onChange={(e) => setEnrollStartDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-3 text-sm"
                  />
                </div>
              </div>
            )}
          </section>

          <div className="flex flex-wrap justify-end gap-3">
            <Link
              href="/planos"
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-5 text-sm font-semibold text-[#2A231C]"
            >
              {t.common.cancel}
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-lg bg-[#3E5C45] px-6 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37] disabled:opacity-60"
            >
              {submitting ? t.common.saving : t.common.save}
            </button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
