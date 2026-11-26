import { and, asc, eq, inArray, isNull, or } from "drizzle-orm";
import type { BibleBook, BibleTranslation, CanonType } from "@/domain/entities/bible";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import { getDb } from "../database/db";
import {
  bibleBooks,
  bibleTranslations,
  userFavoriteTranslations,
} from "../database/schema";

export class DrizzleBibleRepository implements BibleRepository {
  async findAllBooks(): Promise<BibleBook[]> {
    const db = getDb();
    return db
      .select({
        id: bibleBooks.id,
        orderIndex: bibleBooks.orderIndex,
        name: bibleBooks.name,
        abbrev: bibleBooks.abbrev,
        testament: bibleBooks.testament,
        chaptersProtestant: bibleBooks.chaptersProtestant,
        chaptersCatholic: bibleBooks.chaptersCatholic,
        isDeuterocanonical: bibleBooks.isDeuterocanonical,
      })
      .from(bibleBooks)
      .orderBy(asc(bibleBooks.orderIndex));
  }

  async findBooksByIds(ids: string[]): Promise<BibleBook[]> {
    if (ids.length === 0) return [];
    const db = getDb();
    return db
      .select({
        id: bibleBooks.id,
        orderIndex: bibleBooks.orderIndex,
        name: bibleBooks.name,
        abbrev: bibleBooks.abbrev,
        testament: bibleBooks.testament,
        chaptersProtestant: bibleBooks.chaptersProtestant,
        chaptersCatholic: bibleBooks.chaptersCatholic,
        isDeuterocanonical: bibleBooks.isDeuterocanonical,
      })
      .from(bibleBooks)
      .where(inArray(bibleBooks.id, ids))
      .orderBy(asc(bibleBooks.orderIndex));
  }

  async findAllTranslationsForUser(userId?: string | null): Promise<BibleTranslation[]> {
    const db = getDb();
    const whereClause = userId
      ? or(isNull(bibleTranslations.ownerId), eq(bibleTranslations.ownerId, userId))
      : isNull(bibleTranslations.ownerId);

    return db
      .select({
        id: bibleTranslations.id,
        code: bibleTranslations.code,
        name: bibleTranslations.name,
        language: bibleTranslations.language,
        canonType: bibleTranslations.canonType,
        isCustom: bibleTranslations.isCustom,
        ownerId: bibleTranslations.ownerId,
      })
      .from(bibleTranslations)
      .where(whereClause)
      .orderBy(asc(bibleTranslations.isCustom), asc(bibleTranslations.language), asc(bibleTranslations.code));
  }

  async findTranslationById(id: string): Promise<BibleTranslation | null> {
    const db = getDb();
    const rows = await db
      .select({
        id: bibleTranslations.id,
        code: bibleTranslations.code,
        name: bibleTranslations.name,
        language: bibleTranslations.language,
        canonType: bibleTranslations.canonType,
        isCustom: bibleTranslations.isCustom,
        ownerId: bibleTranslations.ownerId,
      })
      .from(bibleTranslations)
      .where(eq(bibleTranslations.id, id))
      .limit(1);

    return rows[0] ?? null;
  }

  async findTranslationByCode(code: string): Promise<BibleTranslation | null> {
    const db = getDb();
    const rows = await db
      .select({
        id: bibleTranslations.id,
        code: bibleTranslations.code,
        name: bibleTranslations.name,
        language: bibleTranslations.language,
        canonType: bibleTranslations.canonType,
        isCustom: bibleTranslations.isCustom,
        ownerId: bibleTranslations.ownerId,
      })
      .from(bibleTranslations)
      .where(eq(bibleTranslations.code, code.toUpperCase()))
      .limit(1);

    return rows[0] ?? null;
  }

  async createCustomTranslation(input: {
    code: string;
    name: string;
    language: string;
    canonType: CanonType;
    ownerId: string;
  }): Promise<BibleTranslation> {
    const db = getDb();
    const [row] = await db
      .insert(bibleTranslations)
      .values({
        code: input.code.toUpperCase(),
        name: input.name,
        language: input.language,
        canonType: input.canonType,
        isCustom: true,
        ownerId: input.ownerId,
      })
      .returning({
        id: bibleTranslations.id,
        code: bibleTranslations.code,
        name: bibleTranslations.name,
        language: bibleTranslations.language,
        canonType: bibleTranslations.canonType,
        isCustom: bibleTranslations.isCustom,
        ownerId: bibleTranslations.ownerId,
      });

    return row;
  }

  async deleteCustomTranslationsByOwner(ownerId: string): Promise<number> {
    const db = getDb();
    const deleted = await db
      .delete(bibleTranslations)
      .where(
        and(
          eq(bibleTranslations.ownerId, ownerId),
          eq(bibleTranslations.isCustom, true),
        ),
      )
      .returning({ id: bibleTranslations.id });
    return deleted.length;
  }

  async findFavoriteTranslationIds(userId: string): Promise<string[]> {
    const db = getDb();
    const rows = await db
      .select({ translationId: userFavoriteTranslations.translationId })
      .from(userFavoriteTranslations)
      .where(eq(userFavoriteTranslations.userId, userId));
    return rows.map((r) => r.translationId);
  }

  async toggleFavoriteTranslation(
    userId: string,
    translationId: string,
  ): Promise<{ favorited: boolean }> {
    const db = getDb();
    const existing = await db
      .select({ translationId: userFavoriteTranslations.translationId })
      .from(userFavoriteTranslations)
      .where(
        and(
          eq(userFavoriteTranslations.userId, userId),
          eq(userFavoriteTranslations.translationId, translationId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .delete(userFavoriteTranslations)
        .where(
          and(
            eq(userFavoriteTranslations.userId, userId),
            eq(userFavoriteTranslations.translationId, translationId),
          ),
        );
      return { favorited: false };
    }

    await db
      .insert(userFavoriteTranslations)
      .values({ userId, translationId })
      .onConflictDoNothing();
    return { favorited: true };
  }

  async deleteFavoritesByUser(userId: string): Promise<void> {
    const db = getDb();
    await db
      .delete(userFavoriteTranslations)
      .where(eq(userFavoriteTranslations.userId, userId));
  }
}
