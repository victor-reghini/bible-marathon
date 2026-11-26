import type { BibleBook, BibleTranslation, CanonType } from "../entities/bible";

export interface BibleRepository {
  findAllBooks(): Promise<BibleBook[]>;
  findBooksByIds(ids: string[]): Promise<BibleBook[]>;
  findAllTranslationsForUser(userId?: string | null): Promise<BibleTranslation[]>;
  findTranslationById(id: string): Promise<BibleTranslation | null>;
  findTranslationByCode(code: string): Promise<BibleTranslation | null>;
  createCustomTranslation(input: {
    code: string;
    name: string;
    language: string;
    canonType: CanonType;
    ownerId: string;
  }): Promise<BibleTranslation>;
  deleteCustomTranslationsByOwner(ownerId: string): Promise<number>;
  findFavoriteTranslationIds(userId: string): Promise<string[]>;
  toggleFavoriteTranslation(
    userId: string,
    translationId: string,
  ): Promise<{ favorited: boolean }>;
  deleteFavoritesByUser(userId: string): Promise<void>;
}
