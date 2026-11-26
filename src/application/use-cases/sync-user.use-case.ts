import {
  ADMIN_EMAIL,
  type Locale,
  type UserProfile,
  type UserRole,
} from "@/domain/entities/user";
import type { BibleRepository } from "@/domain/repositories/bible.repository";
import type { UserRepository } from "@/domain/repositories/user.repository";
import { CURRENT_LEGAL_VERSION } from "./user-privacy.use-case";

export class SyncUserUseCase {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly bibleRepo: BibleRepository,
  ) {}

  async execute(input: {
    id: string;
    email: string;
    displayName: string;
    acceptTerms?: boolean;
  }): Promise<UserProfile> {
    const existing = await this.userRepo.findById(input.id);
    const now = new Date();
    const isAdminEmail = input.email.trim().toLowerCase() === ADMIN_EMAIL;
    const consentFields = input.acceptTerms
      ? {
          termsAcceptedAt: now,
          privacyAcceptedAt: now,
          consentVersion: CURRENT_LEGAL_VERSION,
        }
      : {};

    if (existing) {
      // Never overwrite an already-saved displayName from cached Firebase JWT claims
      const nextDisplayName = existing.displayName?.trim()
        ? existing.displayName
        : input.displayName || existing.email.split("@")[0] || "Leitor";
      const nextRole: UserRole = isAdminEmail ? "admin" : existing.role;

      const needsEmailUpdate = existing.email !== input.email;
      const needsRoleUpdate = existing.role !== nextRole;
      const needsNameBackfill = !existing.displayName?.trim() && Boolean(input.displayName);
      const needsConsentUpdate =
        Boolean(input.acceptTerms) &&
        (!existing.termsAcceptedAt ||
          existing.consentVersion !== CURRENT_LEGAL_VERSION);

      if (
        needsEmailUpdate ||
        needsRoleUpdate ||
        needsNameBackfill ||
        needsConsentUpdate
      ) {
        return this.userRepo.upsert({
          id: input.id,
          email: input.email,
          displayName: nextDisplayName,
          role: nextRole,
          preferredLanguage: existing.preferredLanguage,
          defaultTranslationId: existing.defaultTranslationId,
          ...consentFields,
        });
      }
      return existing;
    }

    const defaultTranslation = await this.bibleRepo.findTranslationByCode("NVI");
    return this.userRepo.upsert({
      id: input.id,
      email: input.email,
      displayName: input.displayName || input.email.split("@")[0] || "Leitor",
      role: isAdminEmail ? "admin" : "member",
      preferredLanguage: "pt",
      defaultTranslationId: defaultTranslation?.id ?? null,
      ...consentFields,
    });
  }

  async updateProfile(
    userId: string,
    data: {
      displayName?: string;
      preferredLanguage?: Locale;
      defaultTranslationId?: string | null;
      acceptTerms?: boolean;
    },
  ): Promise<UserProfile> {
    const now = new Date();
    return this.userRepo.updateProfile(userId, {
      displayName: data.displayName,
      preferredLanguage: data.preferredLanguage,
      defaultTranslationId: data.defaultTranslationId,
      ...(data.acceptTerms
        ? {
            termsAcceptedAt: now,
            privacyAcceptedAt: now,
            consentVersion: CURRENT_LEGAL_VERSION,
          }
        : {}),
    });
  }
}
