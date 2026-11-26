import { asc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import type { Locale, UserProfile, UserRole } from "@/domain/entities/user";
import type { UserRepository } from "@/domain/repositories/user.repository";
import { getDb } from "../database/db";
import { users } from "../database/schema";

const USER_COLUMNS = {
  id: users.id,
  email: users.email,
  displayName: users.displayName,
  role: users.role,
  preferredLanguage: users.preferredLanguage,
  defaultTranslationId: users.defaultTranslationId,
  termsAcceptedAt: users.termsAcceptedAt,
  privacyAcceptedAt: users.privacyAcceptedAt,
  consentVersion: users.consentVersion,
  createdAt: users.createdAt,
};

export class DrizzleUserRepository implements UserRepository {
  async findById(id: string): Promise<UserProfile | null> {
    const db = getDb();
    const rows = await db
      .select(USER_COLUMNS)
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return rows[0] ?? null;
  }

  async findByIds(ids: string[]): Promise<UserProfile[]> {
    if (ids.length === 0) return [];
    const db = getDb();
    return db
      .select(USER_COLUMNS)
      .from(users)
      .where(inArray(users.id, ids));
  }

  async findAll(search?: string): Promise<UserProfile[]> {
    const db = getDb();
    const term = search?.trim();
    if (term) {
      return db
        .select(USER_COLUMNS)
        .from(users)
        .where(
          or(
            ilike(users.email, `%${term}%`),
            ilike(users.displayName, `%${term}%`),
          ),
        )
        .orderBy(asc(users.email));
    }
    return db.select(USER_COLUMNS).from(users).orderBy(asc(users.email));
  }

  async findPaginated(options: {
    search?: string;
    limit: number;
    offset: number;
  }): Promise<{ users: UserProfile[]; total: number }> {
    const db = getDb();
    const term = options.search?.trim();
    const condition = term
      ? or(
          ilike(users.email, `%${term}%`),
          ilike(users.displayName, `%${term}%`),
        )
      : undefined;

    const [rows, countRows] = await Promise.all([
      condition
        ? db
            .select(USER_COLUMNS)
            .from(users)
            .where(condition)
            .orderBy(asc(users.email))
            .limit(options.limit)
            .offset(options.offset)
        : db
            .select(USER_COLUMNS)
            .from(users)
            .orderBy(asc(users.email))
            .limit(options.limit)
            .offset(options.offset),
      condition
        ? db
            .select({ count: sql<number>`count(*)::int` })
            .from(users)
            .where(condition)
        : db.select({ count: sql<number>`count(*)::int` }).from(users),
    ]);

    return {
      users: rows,
      total: countRows[0]?.count ?? 0,
    };
  }

  async upsert(user: {
    id: string;
    email: string;
    displayName: string;
    role?: UserRole;
    preferredLanguage?: Locale;
    defaultTranslationId?: string | null;
    termsAcceptedAt?: Date | null;
    privacyAcceptedAt?: Date | null;
    consentVersion?: string | null;
  }): Promise<UserProfile> {
    const db = getDb();
    const updateSet: Partial<typeof users.$inferInsert> = {
      email: user.email,
      displayName: user.displayName,
    };
    if (user.role !== undefined) {
      updateSet.role = user.role;
    }
    if (user.preferredLanguage !== undefined) {
      updateSet.preferredLanguage = user.preferredLanguage;
    }
    if (user.termsAcceptedAt !== undefined) {
      updateSet.termsAcceptedAt = user.termsAcceptedAt;
    }
    if (user.privacyAcceptedAt !== undefined) {
      updateSet.privacyAcceptedAt = user.privacyAcceptedAt;
    }
    if (user.consentVersion !== undefined) {
      updateSet.consentVersion = user.consentVersion;
    }

    const [row] = await db
      .insert(users)
      .values({
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role ?? "member",
        preferredLanguage: user.preferredLanguage ?? "pt",
        defaultTranslationId: user.defaultTranslationId ?? null,
        termsAcceptedAt: user.termsAcceptedAt ?? null,
        privacyAcceptedAt: user.privacyAcceptedAt ?? null,
        consentVersion: user.consentVersion ?? null,
      })
      .onConflictDoUpdate({
        target: users.id,
        set: updateSet,
      })
      .returning(USER_COLUMNS);

    return row;
  }

  async updateProfile(
    id: string,
    data: {
      displayName?: string;
      preferredLanguage?: Locale;
      defaultTranslationId?: string | null;
      termsAcceptedAt?: Date | null;
      privacyAcceptedAt?: Date | null;
      consentVersion?: string | null;
    },
  ): Promise<UserProfile> {
    const db = getDb();
    const updateData: Partial<typeof users.$inferInsert> = {};
    if (data.displayName !== undefined) {
      updateData.displayName = data.displayName;
    }
    if (data.preferredLanguage !== undefined) {
      updateData.preferredLanguage = data.preferredLanguage;
    }
    if (data.defaultTranslationId !== undefined) {
      updateData.defaultTranslationId = data.defaultTranslationId;
    }
    if (data.termsAcceptedAt !== undefined) {
      updateData.termsAcceptedAt = data.termsAcceptedAt;
    }
    if (data.privacyAcceptedAt !== undefined) {
      updateData.privacyAcceptedAt = data.privacyAcceptedAt;
    }
    if (data.consentVersion !== undefined) {
      updateData.consentVersion = data.consentVersion;
    }

    const [row] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, id))
      .returning(USER_COLUMNS);

    return row;
  }

  async updateRole(id: string, role: UserRole): Promise<UserProfile> {
    const db = getDb();
    const [row] = await db
      .update(users)
      .set({ role })
      .where(eq(users.id, id))
      .returning(USER_COLUMNS);
    return row;
  }

  async deleteById(id: string): Promise<void> {
    const db = getDb();
    await db.delete(users).where(eq(users.id, id));
  }
}
