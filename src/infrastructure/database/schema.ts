import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { CanonType, PlanCanonType, TestamentType } from "@/domain/entities/bible";
import type { EnrollmentStatus } from "@/domain/entities/enrollment";
import type { LogSource, MoodType } from "@/domain/entities/reading-log";
import type { PlanMode } from "@/domain/entities/reading-plan";
import type { Locale, UserRole } from "@/domain/entities/user";

export const bibleTranslations = pgTable("bible_translations", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  language: text("language").notNull().default("pt-BR"),
  canonType: text("canon_type").$type<CanonType>().notNull().default("protestant_66"),
  isCustom: boolean("is_custom").notNull().default(false),
  ownerId: text("owner_id"),
});

export const bibleBooks = pgTable("bible_books", {
  id: text("id").primaryKey(),
  orderIndex: integer("order_index").notNull(),
  name: text("name").notNull(),
  abbrev: text("abbrev").notNull(),
  testament: text("testament").$type<TestamentType>().notNull(),
  chaptersProtestant: integer("chapters_protestant").notNull(),
  chaptersCatholic: integer("chapters_catholic").notNull(),
  isDeuterocanonical: boolean("is_deuterocanonical").notNull().default(false),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(), // Firebase UID
  email: text("email").notNull().unique(),
  displayName: text("display_name").notNull(),
  role: text("role").$type<UserRole>().notNull().default("member"),
  preferredLanguage: text("preferred_language").$type<Locale>().notNull().default("pt"),
  defaultTranslationId: uuid("default_translation_id").references(
    () => bibleTranslations.id,
    { onDelete: "set null" },
  ),
  termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }),
  privacyAcceptedAt: timestamp("privacy_accepted_at", { withTimezone: true }),
  consentVersion: text("consent_version"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const userFavoriteTranslations = pgTable(
  "user_favorite_translations",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    translationId: uuid("translation_id")
      .notNull()
      .references(() => bibleTranslations.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.translationId] })],
);

export const readingPlans = pgTable(
  "reading_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: text("owner_id").references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    mode: text("mode").$type<PlanMode>().notNull(),
    canonScope: text("canon_scope").$type<PlanCanonType>().notNull().default("protestant_66"),
    isPublic: boolean("is_public").notNull().default(false),
    isSystem: boolean("is_system").notNull().default(false),
    isDated: boolean("is_dated").notNull().default(true),
    totalDays: integer("total_days"),
    totalItems: integer("total_items").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_reading_plans_owner").on(table.ownerId),
    index("idx_reading_plans_public").on(table.isPublic),
  ],
);

export const planItems = pgTable(
  "plan_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => readingPlans.id, { onDelete: "cascade" }),
    orderIndex: integer("order_index").notNull(),
    dayNumber: integer("day_number"),
    bookId: text("book_id")
      .notNull()
      .references(() => bibleBooks.id),
    chapterStart: integer("chapter_start").notNull(),
    chapterEnd: integer("chapter_end").notNull(),
    verseStart: integer("verse_start"),
    verseEnd: integer("verse_end"),
    label: text("label").notNull(),
  },
  (table) => [index("idx_plan_items_plan_order").on(table.planId, table.orderIndex)],
);

export const planEnrollments = pgTable(
  "plan_enrollments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: uuid("plan_id")
      .notNull()
      .references(() => readingPlans.id, { onDelete: "cascade" }),
    translationId: uuid("translation_id")
      .notNull()
      .references(() => bibleTranslations.id),
    startDate: date("start_date").notNull(),
    targetEndDate: date("target_end_date"),
    isDated: boolean("is_dated").notNull().default(true),
    status: text("status").$type<EnrollmentStatus>().notNull().default("active"),
    scheduleOverrides: jsonb("schedule_overrides")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_enrollments_user").on(table.userId),
    index("idx_enrollments_plan").on(table.planId),
  ],
);

export const readingLogs = pgTable(
  "reading_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    enrollmentId: uuid("enrollment_id").references(() => planEnrollments.id, {
      onDelete: "set null",
    }),
    planItemId: uuid("plan_item_id").references(() => planItems.id, {
      onDelete: "set null",
    }),
    translationId: uuid("translation_id")
      .notNull()
      .references(() => bibleTranslations.id),
    bookId: text("book_id")
      .notNull()
      .references(() => bibleBooks.id),
    chapterStart: integer("chapter_start").notNull(),
    chapterEnd: integer("chapter_end").notNull(),
    verseStart: integer("verse_start"),
    verseEnd: integer("verse_end"),
    readDate: date("read_date").notNull(),
    mood: text("mood").$type<MoodType>(),
    comment: text("comment"),
    source: text("source").$type<LogSource>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_reading_logs_user_date").on(table.userId, table.readDate),
    index("idx_reading_logs_user_translation").on(table.userId, table.translationId),
    index("idx_reading_logs_enrollment_item").on(table.enrollmentId, table.planItemId),
  ],
);

export const communities = pgTable(
  "communities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizerId: text("organizer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    isPublic: boolean("is_public").notNull().default(true),
    inviteCode: text("invite_code").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_communities_organizer").on(table.organizerId)],
);

export const communityMembers = pgTable(
  "community_members",
  {
    communityId: uuid("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.communityId, table.userId] })],
);

export const communityPosts = pgTable(
  "community_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    communityId: uuid("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("idx_community_posts_comm").on(table.communityId)],
);

export const communityPostLikes = pgTable(
  "community_post_likes",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => communityPosts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.postId, table.userId] })],
);

export const communityPlans = pgTable(
  "community_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    communityId: uuid("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    planId: uuid("plan_id")
      .notNull()
      .references(() => readingPlans.id, { onDelete: "cascade" }),
    sharedByUserId: text("shared_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sharedAt: timestamp("shared_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("idx_community_plans_unique").on(table.communityId, table.planId),
  ],
);
