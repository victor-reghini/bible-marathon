"use client";

import { useEffect, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { MoodType } from "@/domain/entities/reading-log";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { MOOD_OPTIONS } from "@/presentation/lib/api-client";

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect x="4" y="4" width="24" height="24" rx="4" fill="#6E4F3A" />
      <rect x="4" y="4" width="5" height="24" rx="2" fill="#573E2D" />
      <rect x="9" y="6" width="17" height="20" rx="2" fill="#FAF7EE" />
      <path d="M18 6V17L20.5 14.8L23 17V6H18Z" fill="#3E5C45" />
      <line x1="12" y1="11" x2="16" y2="11" stroke="#6E4F3A" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="15" x2="16" y2="15" stroke="#6E4F3A" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="12" y1="19" x2="22" y2="19" stroke="#C5B9A0" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function LoadingPaper({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-4 rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-6"
    >
      <p className="text-sm font-medium text-[#5C5145]">{label ?? t.common.loading}</p>
      <div className="space-y-2.5">
        <div className="h-4 w-2/3 animate-pulse rounded bg-[#E2D9C5]" />
        <div className="h-4 w-full animate-pulse rounded bg-[#E2D9C5]" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-[#E2D9C5]" />
      </div>
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-[#C6938E] bg-[#F6E3E1] p-4 text-[#6B2520] sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm font-medium">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#8E3B36] bg-[#FAF7EE] px-4 text-sm font-semibold text-[#6B2520] transition-colors hover:bg-[#EFE9DA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8E3B36]"
        >
          {t.common.retry}
        </button>
      )}
    </div>
  );
}

export function EmptyPaperState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#BFB297] bg-[#FAF7EE] p-6 text-center sm:p-8">
      <h3 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5C5145]">
        {description}
      </p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  percentage,
  tone = "green",
  label,
}: {
  percentage: number;
  tone?: "green" | "brown" | "behind";
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const fillClass =
    tone === "brown"
      ? "bg-[#6E4F3A]"
      : tone === "behind"
        ? "bg-[#9A562B]"
        : "bg-[#3E5C45]";

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `${clamped}%`}
      className="h-2.5 w-full overflow-hidden rounded-full border border-[#D8CEB8] bg-[#FAF7EE]"
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${fillClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function MoodSelector({
  value,
  onChange,
}: {
  value: MoodType | null;
  onChange: (mood: MoodType | null) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-2">
      {MOOD_OPTIONS.map((opt) => {
        const selected = value === opt.value;
        const translated = t.moods?.[opt.value] ?? {
          label: opt.label,
          description: opt.description,
        };
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(selected ? null : opt.value)}
            title={translated.description}
            className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5C45] ${
              selected
                ? "border-[#3E5C45] bg-[#3E5C45] text-[#FAF7EE]"
                : "border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C] hover:border-[#6E4F3A] hover:bg-[#ECE3D8]"
            }`}
          >
            {translated.label}
          </button>
        );
      })}
    </div>
  );
}

export function ModalDialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-dialog-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2A231C]/50 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90dvh] w-full overflow-y-auto rounded-t-2xl border border-[#D8CEB8] bg-[#FAF7EE] p-5 shadow-lg sm:max-w-lg sm:rounded-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#D8CEB8] pb-3">
          <h2
            id="modal-dialog-title"
            className="font-serif-editorial text-lg font-semibold text-[#2A231C]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#D8CEB8] bg-[#EFE9DA] text-[#2A231C] hover:bg-[#E2D9C5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5C45]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function getVisiblePageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) {
    pages.push("ellipsis");
  }
  for (let p = left; p <= right; p++) {
    pages.push(p);
  }
  if (right < total - 1) {
    pages.push("ellipsis");
  }
  pages.push(total);
  return pages;
}

export function PaginationControls({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  itemLabel?: string;
}) {
  const { t } = useI18n();
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);
  const visiblePages = getVisiblePageNumbers(safePage, totalPages);

  const showingTemplate =
    t.common?.showingRange ?? "Mostrando {start}-{end} de {total}";
  const pageOfTemplate = t.common?.pageOf ?? "Página {page} de {total}";
  const previousLabel = t.common?.previous ?? "Anterior";
  const nextLabel = t.common?.next ?? "Próxima";

  const rangeText = showingTemplate
    .replace("{start}", String(start))
    .replace("{end}", String(end))
    .replace("{total}", String(totalItems));
  const pageOfText = pageOfTemplate
    .replace("{page}", String(safePage))
    .replace("{total}", String(totalPages));

  return (
    <nav
      aria-label={pageOfText}
      className="flex flex-col gap-3 rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs font-medium text-[#5C5145] tabular-nums">
        {rangeText}
        {itemLabel ? ` (${itemLabel})` : ""}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label={previousLabel}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-3 text-xs font-semibold text-[#2A231C] transition-colors hover:bg-[#E2D9C5] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5C45]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>{previousLabel}</span>
        </button>

        <div className="flex flex-wrap items-center gap-1">
          {visiblePages.map((entry, idx) =>
            entry === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                className="inline-flex min-h-[44px] min-w-[32px] items-center justify-center text-xs font-semibold text-[#5C5145]"
              >
                ...
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                onClick={() => onPageChange(entry)}
                aria-current={entry === safePage ? "page" : undefined}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border px-2.5 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5C45] ${
                  entry === safePage
                    ? "border-[#3E5C45] bg-[#3E5C45] text-[#FAF7EE]"
                    : "border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C] hover:bg-[#E2D9C5]"
                }`}
              >
                {entry}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label={nextLabel}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-3 text-xs font-semibold text-[#2A231C] transition-colors hover:bg-[#E2D9C5] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5C45]"
        >
          <span>{nextLabel}</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
