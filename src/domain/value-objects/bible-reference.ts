import type { BibleBook, CanonType } from "../entities/bible";
import { getBookChaptersForCanon } from "../entities/bible";
import { DomainError } from "../errors/domain-error";

export function formatBibleReference(
  bookName: string,
  chapterStart: number,
  chapterEnd: number,
  verseStart?: number | null,
  verseEnd?: number | null,
): string {
  const chapterRange =
    chapterStart === chapterEnd ? `${chapterStart}` : `${chapterStart}-${chapterEnd}`;

  if (verseStart != null && verseEnd != null) {
    if (chapterStart === chapterEnd) {
      const verseRange =
        verseStart === verseEnd ? `${verseStart}` : `${verseStart}-${verseEnd}`;
      return `${bookName} ${chapterStart}:${verseRange}`;
    }
    return `${bookName} ${chapterStart}:${verseStart}-${chapterEnd}:${verseEnd}`;
  }

  if (verseStart != null) {
    return `${bookName} ${chapterStart}:${verseStart}`;
  }

  return `${bookName} ${chapterRange}`;
}

export function expandChapters(
  bookId: string,
  chapterStart: number,
  chapterEnd: number,
): string[] {
  if (chapterStart < 1 || chapterEnd < chapterStart) {
    throw new DomainError(
      `Intervalo de capítulos inválido: ${chapterStart}-${chapterEnd}.`,
      "VALIDATION_ERROR",
    );
  }
  const keys: string[] = [];
  for (let ch = chapterStart; ch <= chapterEnd; ch++) {
    keys.push(`${bookId}:${ch}`);
  }
  return keys;
}

export function validateChapterRangeForCanon(
  book: BibleBook,
  chapterStart: number,
  chapterEnd: number,
  canon: CanonType,
): void {
  const maxChapters = getBookChaptersForCanon(book, canon);
  if (maxChapters <= 0) {
    throw new DomainError(
      `O livro "${book.name}" não faz parte do cânon selecionado.`,
      "VALIDATION_ERROR",
    );
  }
  if (chapterStart < 1 || chapterEnd < chapterStart || chapterEnd > maxChapters) {
    throw new DomainError(
      `Capítulo inválido para ${book.name} (máximo ${maxChapters} capítulos nesta tradução).`,
      "VALIDATION_ERROR",
    );
  }
}
