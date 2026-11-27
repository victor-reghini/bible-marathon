"use client";

import { useMemo, useState } from "react";
import { Star } from "lucide-react";
import type { BibleTranslation } from "@/domain/entities/bible";
import { useI18n } from "@/presentation/i18n/i18n-context";

export function TranslationSelect({
  id,
  translations,
  favoriteIds = [],
  value,
  onChange,
  includeEmptyOption = false,
  emptyLabel,
  className = "min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]",
}: {
  id?: string;
  translations: BibleTranslation[];
  favoriteIds?: string[];
  value: string;
  onChange: (nextId: string) => void;
  includeEmptyOption?: boolean;
  emptyLabel?: string;
  className?: string;
}) {
  const { t } = useI18n();
  const [showAll, setShowAll] = useState(false);

  const favSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const hasFavorites = favoriteIds.length > 0;

  const displayedTranslations = useMemo(() => {
    if (!hasFavorites || showAll) return translations;
    const filtered = translations.filter((tr) => favSet.has(tr.id) || tr.id === value);
    return filtered.length > 0 ? filtered : translations;
  }, [hasFavorites, showAll, translations, favSet, value]);

  return (
    <div className="space-y-1.5">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={className}
      >
        {includeEmptyOption && (
          <option value="">{emptyLabel ?? t.common.allTranslations}</option>
        )}
        {displayedTranslations.map((tr) => (
          <option key={tr.id} value={tr.id}>
            {favSet.has(tr.id) ? "★ " : ""}
            {tr.code} - {tr.name} ({tr.language},{" "}
            {tr.canonType === "catholic_73" ? t.common.books73 : t.common.books66})
          </option>
        ))}
      </select>

      {hasFavorites && translations.length > displayedTranslations.length && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="text-xs font-semibold text-[#3E5C45] hover:underline"
        >
          {t.common.showAllTranslations} ({translations.length})
        </button>
      )}
      {hasFavorites && showAll && (
        <button
          type="button"
          onClick={() => setShowAll(false)}
          aria-label={t.common.onlyFavorites}
          title={t.common.onlyFavorites}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#6E4F3A] hover:underline"
        >
          <Star
            className="h-3.5 w-3.5 fill-[#6E4F3A] text-[#6E4F3A]"
            aria-hidden="true"
          />
          <span>({favoriteIds.length})</span>
        </button>
      )}
    </div>
  );
}
