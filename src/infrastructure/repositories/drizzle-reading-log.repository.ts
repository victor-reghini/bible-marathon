import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { ReadingLog } from "@/domain/entities/reading-log";
import type {
  CreateReadingLogInput,
  ReadingLogFilter,
  ReadingLogRepository,
  UpdateReadingLogInput,
} from "@/domain/repositories/reading-log.repository";
import { getDb } from "../database/db";
import { readingLogs } from "../database/schema";

const LOG_COLUMNS = {
  id: readingLogs.id,
  userId: readingLogs.userId,
  enrollmentId: readingLogs.enrollmentId,
  planItemId: readingLogs.planItemId,
  translationId: readingLogs.translationId,
  bookId: readingLogs.bookId,
  chapterStart: readingLogs.chapterStart,
  chapterEnd: readingLogs.chapterEnd,
  verseStart: readingLogs.verseStart,
  verseEnd: readingLogs.verseEnd,
  readDate: readingLogs.readDate,
  mood: readingLogs.mood,
  comment: readingLogs.comment,
  source: readingLogs.source,
  createdAt: readingLogs.createdAt,
};

export class DrizzleReadingLogRepository implements ReadingLogRepository {
  async findById(id: string): Promise<ReadingLog | null> {
    const db = getDb();
    const rows = await db
      .select(LOG_COLUMNS)
      .from(readingLogs)
      .where(eq(readingLogs.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  private buildUserConditions(
    userId: string,
    filter?: Omit<ReadingLogFilter, "limit" | "offset">,
  ) {
    const conditions = [eq(readingLogs.userId, userId)];
    if (filter?.translationId) {
      conditions.push(eq(readingLogs.translationId, filter.translationId));
    }
    if (filter?.mood) {
      conditions.push(eq(readingLogs.mood, filter.mood));
    }
    if (filter?.bookId) {
      conditions.push(eq(readingLogs.bookId, filter.bookId));
    }
    if (filter?.enrollmentId) {
      conditions.push(eq(readingLogs.enrollmentId, filter.enrollmentId));
    }
    return conditions;
  }

  async findByUserId(userId: string, filter?: ReadingLogFilter): Promise<ReadingLog[]> {
    const db = getDb();
    const conditions = this.buildUserConditions(userId, filter);

    const baseQuery = db
      .select(LOG_COLUMNS)
      .from(readingLogs)
      .where(and(...conditions))
      .orderBy(desc(readingLogs.readDate), desc(readingLogs.createdAt));

    if (filter?.limit != null && filter?.offset != null) {
      return baseQuery.limit(filter.limit).offset(filter.offset);
    }
    if (filter?.limit != null) {
      return baseQuery.limit(filter.limit);
    }
    return baseQuery;
  }

  async countByUserId(
    userId: string,
    filter?: Omit<ReadingLogFilter, "limit" | "offset">,
  ): Promise<number> {
    const db = getDb();
    const conditions = this.buildUserConditions(userId, filter);
    const rows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(readingLogs)
      .where(and(...conditions));
    return rows[0]?.count ?? 0;
  }

  async findByUserIds(userIds: string[]): Promise<ReadingLog[]> {
    if (userIds.length === 0) return [];
    const db = getDb();
    return db
      .select(LOG_COLUMNS)
      .from(readingLogs)
      .where(inArray(readingLogs.userId, userIds));
  }

  async findByEnrollmentId(enrollmentId: string): Promise<ReadingLog[]> {
    const db = getDb();
    return db
      .select(LOG_COLUMNS)
      .from(readingLogs)
      .where(eq(readingLogs.enrollmentId, enrollmentId))
      .orderBy(desc(readingLogs.readDate), desc(readingLogs.createdAt));
  }

  async findByEnrollmentAndItem(
    enrollmentId: string,
    planItemId: string,
  ): Promise<ReadingLog | null> {
    const db = getDb();
    const rows = await db
      .select(LOG_COLUMNS)
      .from(readingLogs)
      .where(
        and(
          eq(readingLogs.enrollmentId, enrollmentId),
          eq(readingLogs.planItemId, planItemId),
        ),
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async create(input: CreateReadingLogInput): Promise<ReadingLog> {
    const db = getDb();
    const [row] = await db
      .insert(readingLogs)
      .values({
        userId: input.userId,
        enrollmentId: input.enrollmentId,
        planItemId: input.planItemId,
        translationId: input.translationId,
        bookId: input.bookId,
        chapterStart: input.chapterStart,
        chapterEnd: input.chapterEnd,
        verseStart: input.verseStart,
        verseEnd: input.verseEnd,
        readDate: input.readDate,
        mood: input.mood,
        comment: input.comment,
        source: input.source,
      })
      .returning(LOG_COLUMNS);
    return row;
  }

  async update(id: string, input: UpdateReadingLogInput): Promise<ReadingLog> {
    const db = getDb();
    const [row] = await db
      .update(readingLogs)
      .set({
        ...(input.mood !== undefined ? { mood: input.mood } : {}),
        ...(input.comment !== undefined ? { comment: input.comment } : {}),
        ...(input.readDate !== undefined ? { readDate: input.readDate } : {}),
        ...(input.translationId !== undefined ? { translationId: input.translationId } : {}),
      })
      .where(eq(readingLogs.id, id))
      .returning(LOG_COLUMNS);
    return row;
  }

  async delete(id: string): Promise<void> {
    const db = getDb();
    await db.delete(readingLogs).where(eq(readingLogs.id, id));
  }

  async deleteByUserId(userId: string): Promise<number> {
    const db = getDb();
    const deleted = await db
      .delete(readingLogs)
      .where(eq(readingLogs.userId, userId))
      .returning({ id: readingLogs.id });
    return deleted.length;
  }
}
