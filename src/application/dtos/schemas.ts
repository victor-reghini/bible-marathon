import { z } from "zod";

export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato AAAA-MM-DD.");

export const MoodSchema = z.enum([
  "inspired",
  "peaceful",
  "reflective",
  "challenged",
  "grateful",
  "tired",
]);

export const LocaleSchema = z.enum(["pt", "en", "es", "it", "fr"]);

export const CanonTypeSchema = z.enum(["protestant_66", "catholic_73"]);
export const PlanCanonTypeSchema = z.enum(["protestant_66", "catholic_73", "custom"]);

export const CustomPlanItemSchema = z.object({
  dayNumber: z.number().int().min(1).nullable().optional(),
  bookId: z.string().min(1),
  chapterStart: z.number().int().min(1),
  chapterEnd: z.number().int().min(1),
  verseStart: z.number().int().min(1).nullable().optional(),
  verseEnd: z.number().int().min(1).nullable().optional(),
});

export const CreatePlanSchema = z.object({
  title: z.string().trim().min(2, "Informe um título para o plano.").max(120),
  description: z.string().trim().max(500).optional().default(""),
  mode: z.enum(["by_books", "by_chapters", "interleaved"]),
  canonScope: PlanCanonTypeSchema.optional().default("protestant_66"),
  isPublic: z.boolean().optional().default(false),
  isDated: z.boolean().optional().default(true),
  totalDays: z.number().int().min(1).max(3650).nullable().optional(),
  chaptersPerDay: z.number().int().min(1).max(150).nullable().optional(),
  splitChaptersIndividually: z.boolean().optional().default(false),
  bookIds: z.array(z.string().min(1)).optional(),
  tracks: z.array(z.array(z.string().min(1)).min(1)).optional(),
  customItems: z.array(CustomPlanItemSchema).optional(),
  autoEnroll: z
    .object({
      translationId: z.string().uuid(),
      startDate: IsoDateSchema,
    })
    .optional(),
});

export const UpdatePlanSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  isPublic: z.boolean().optional(),
});

export const CreateEnrollmentSchema = z.object({
  planId: z.string().uuid(),
  translationId: z.string().uuid(),
  startDate: IsoDateSchema,
  isDated: z.boolean().optional(),
});

export const UpdateEnrollmentSchema = z.object({
  translationId: z.string().uuid().optional(),
  status: z.enum(["active", "completed", "paused"]).optional(),
  startDate: IsoDateSchema.optional(),
});

export const RecalculateEnrollmentSchema = z.object({
  strategy: z.enum(["keep_end_date", "keep_pace"]),
  todayIso: IsoDateSchema.optional(),
});

export const CreateReadingLogSchema = z.object({
  source: z.enum(["plan", "manual"]),
  enrollmentId: z.string().uuid().nullable().optional(),
  planItemId: z.string().uuid().nullable().optional(),
  translationId: z.string().uuid(),
  bookId: z.string().min(1).optional(),
  chapterStart: z.number().int().min(1).optional(),
  chapterEnd: z.number().int().min(1).optional(),
  verseStart: z.number().int().min(1).nullable().optional(),
  verseEnd: z.number().int().min(1).nullable().optional(),
  readDate: IsoDateSchema,
  mood: MoodSchema.nullable().optional(),
  comment: z.string().trim().max(2000).nullable().optional(),
});

export const UpdateReadingLogSchema = z.object({
  mood: MoodSchema.nullable().optional(),
  comment: z.string().trim().max(2000).nullable().optional(),
  readDate: IsoDateSchema.optional(),
  translationId: z.string().uuid().optional(),
});

export const CreateCustomTranslationSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Sigla deve ter pelo menos 2 caracteres.")
    .max(12, "Sigla deve ter no máximo 12 caracteres."),
  name: z.string().trim().min(2, "Informe o nome da tradução.").max(100),
  language: z.string().trim().min(2).max(20).optional().default("pt-BR"),
  canonType: CanonTypeSchema,
});

export const ToggleFavoriteTranslationSchema = z.object({
  translationId: z.string().uuid(),
});

export const UpdateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  preferredLanguage: LocaleSchema.optional(),
  defaultTranslationId: z.string().uuid().nullable().optional(),
});

export const UpdateUserRoleSchema = z.object({
  role: z.enum(["member", "organizer"]),
});

export const CreateCommunitySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional().default(""),
  isPublic: z.boolean().optional().default(true),
});

export const UpdateCommunitySchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  isPublic: z.boolean().optional(),
  regenerateInviteCode: z.boolean().optional(),
});

export const JoinByCodeSchema = z.object({
  inviteCode: z.string().trim().min(4).max(20),
});

export const CreateCommunityPostSchema = z.object({
  title: z.string().trim().min(2).max(140),
  content: z.string().trim().min(2).max(3000),
});

export const ShareCommunityPlanSchema = z.object({
  planId: z.string().uuid(),
});
