export type CanonType = "protestant_66" | "catholic_73";
export type PlanCanonType = CanonType | "custom";
export type TestamentType = "old" | "deuterocanonical" | "new";

export interface BibleBook {
  id: string;
  orderIndex: number;
  name: string;
  abbrev: string;
  testament: TestamentType;
  chaptersProtestant: number;
  chaptersCatholic: number;
  isDeuterocanonical: boolean;
}

export interface BibleTranslation {
  id: string;
  code: string;
  name: string;
  language: string;
  canonType: CanonType;
  isCustom: boolean;
  ownerId: string | null;
}

export function getBookChaptersForCanon(book: BibleBook, canon: CanonType): number {
  return canon === "catholic_73" ? book.chaptersCatholic : book.chaptersProtestant;
}

export function isBookInCanon(book: BibleBook, canon: CanonType): boolean {
  return getBookChaptersForCanon(book, canon) > 0;
}
