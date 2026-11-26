"use client";

import { useState, type FormEvent } from "react";
import type { BibleTranslation } from "@/domain/entities/bible";
import type { RecalculationStrategy } from "@/domain/services/plan-schedule.service";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch, getTodayClientIso } from "@/presentation/lib/api-client";
import { TranslationSelect } from "./translation-select";
import { ModalDialog } from "./ui-primitives";

export function EnrollModal({
  open,
  plan,
  translations,
  favoriteIds = [],
  defaultTranslationId,
  onClose,
  onSuccess,
}: {
  open: boolean;
  plan: { id: string; title: string; isDated: boolean } | null;
  translations: BibleTranslation[];
  favoriteIds?: string[];
  defaultTranslationId?: string | null;
  onClose: () => void;
  onSuccess: (enrollmentId: string) => void;
}) {
  const { t } = useI18n();
  const [translationId, setTranslationId] = useState(
    defaultTranslationId || favoriteIds[0] || translations[0]?.id || "",
  );
  const [startDate, setStartDate] = useState(getTodayClientIso());
  const [isDated, setIsDated] = useState(plan?.isDated ?? true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!plan) return null;

  const effectiveTranslationId =
    translationId || defaultTranslationId || favoriteIds[0] || translations[0]?.id || "";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveTranslationId) {
      setError("Selecione uma tradução bíblica.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ enrollment: { id: string } }>("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({
          planId: plan.id,
          translationId: effectiveTranslationId,
          startDate,
          isDated: plan.isDated ? isDated : false,
        }),
      });
      onSuccess(res.enrollment.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao iniciar plano.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog open={open} title={`${t.plansPage.startPlan}: ${plan.title}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#C6938E] bg-[#F6E3E1] p-3 text-sm text-[#6B2520]">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="enroll-translation"
            className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
          >
            {t.todayPage.translationRead}
          </label>
          <TranslationSelect
            id="enroll-translation"
            translations={translations}
            favoriteIds={favoriteIds}
            value={effectiveTranslationId}
            onChange={setTranslationId}
          />
        </div>

        <div>
          <label
            htmlFor="enroll-start-date"
            className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
          >
            {t.todayPage.readDate}
          </label>
          <input
            id="enroll-start-date"
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
          />
        </div>

        {plan.isDated && (
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-[#D8CEB8] bg-[#EFE9DA] p-3">
            <input
              type="checkbox"
              checked={isDated}
              onChange={(e) => setIsDated(e.target.checked)}
              className="h-5 w-5 accent-[#3E5C45]"
            />
            <span className="text-sm text-[#2A231C]">
              Acompanhar com calendário diário (permite recalcular atrasos e adiantamentos)
            </span>
          </label>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold text-[#2A231C]"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37] disabled:opacity-60"
          >
            {submitting ? t.common.saving : t.plansPage.startPlan}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

export function RecalculateModal({
  open,
  enrollment,
  onClose,
  onRecalculated,
}: {
  open: boolean;
  enrollment: {
    enrollmentId: string;
    planTitle: string;
    targetEndDate: string | null;
    behindItemsCount: number;
    aheadItemsCount: number;
  } | null;
  onClose: () => void;
  onRecalculated: () => void;
}) {
  const { t, formatDate } = useI18n();
  const [strategy, setStrategy] = useState<RecalculationStrategy>("keep_pace");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!enrollment) return null;

  const handleConfirm = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/api/enrollments/${enrollment.enrollmentId}/recalculate`, {
        method: "POST",
        body: JSON.stringify({
          strategy,
          todayIso: getTodayClientIso(),
        }),
      });
      onRecalculated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao recalcular cronograma.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog open={open} title={t.dashboard.recalculate} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-[#5C5145]">
          <span className="font-semibold text-[#2A231C]">{enrollment.planTitle}</span>
        </p>

        <div className="rounded-lg border border-[#D8CEB8] bg-[#EFE9DA] p-3 text-sm text-[#2A231C]">
          {enrollment.behindItemsCount > 0 ? (
            <p>
              Você possui{" "}
              <span className="font-semibold text-[#9A562B]">
                {enrollment.behindItemsCount} etapa(s) atrasada(s)
              </span>
              . Escolha como redistribuir as leituras restantes a partir de hoje.
            </p>
          ) : (
            <p>
              Você está adiantado em{" "}
              <span className="font-semibold text-[#3E5C45]">
                {enrollment.aheadItemsCount} etapa(s)
              </span>
              . Reajuste o calendário a partir de hoje.
            </p>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-[#C6938E] bg-[#F6E3E1] p-3 text-sm text-[#6B2520]">
            {error}
          </div>
        )}

        <div className="space-y-2.5">
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#D8CEB8] bg-[#F5F0E4] p-3.5 hover:border-[#3E5C45]">
            <input
              type="radio"
              name="recalc-strategy"
              checked={strategy === "keep_pace"}
              onChange={() => setStrategy("keep_pace")}
              className="mt-1 h-4 w-4 accent-[#3E5C45]"
            />
            <div>
              <p className="text-sm font-semibold text-[#2A231C]">
                Manter ritmo diário original
              </p>
              <p className="text-xs text-[#5C5145]">
                Preserva a carga diária planejada e ajusta a data de término a partir de hoje.
              </p>
            </div>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#D8CEB8] bg-[#F5F0E4] p-3.5 hover:border-[#3E5C45]">
            <input
              type="radio"
              name="recalc-strategy"
              checked={strategy === "keep_end_date"}
              onChange={() => setStrategy("keep_end_date")}
              className="mt-1 h-4 w-4 accent-[#3E5C45]"
            />
            <div>
              <p className="text-sm font-semibold text-[#2A231C]">
                Manter data de término ({formatDate(enrollment.targetEndDate)})
              </p>
              <p className="text-xs text-[#5C5145]">
                Redistribui todas as etapas pendentes igualmente entre hoje e a data final original.
              </p>
            </div>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold text-[#2A231C]"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirm}
            className="min-h-[44px] rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37] disabled:opacity-60"
          >
            {submitting ? t.common.saving : t.common.confirm}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
