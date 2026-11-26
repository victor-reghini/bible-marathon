import type { Locale, UserProfile, UserRole } from "../entities/user";

export interface UserRepository {
  findById(id: string): Promise<UserProfile | null>;
  findByIds(ids: string[]): Promise<UserProfile[]>;
  findAll(search?: string): Promise<UserProfile[]>;
  findPaginated(options: {
    search?: string;
    limit: number;
    offset: number;
  }): Promise<{ users: UserProfile[]; total: number }>;
  upsert(user: {
    id: string;
    email: string;
    displayName: string;
    role?: UserRole;
    preferredLanguage?: Locale;
    defaultTranslationId?: string | null;
    termsAcceptedAt?: Date | null;
    privacyAcceptedAt?: Date | null;
    consentVersion?: string | null;
  }): Promise<UserProfile>;
  updateProfile(
    id: string,
    data: {
      displayName?: string;
      preferredLanguage?: Locale;
      defaultTranslationId?: string | null;
      termsAcceptedAt?: Date | null;
      privacyAcceptedAt?: Date | null;
      consentVersion?: string | null;
    },
  ): Promise<UserProfile>;
  updateRole(id: string, role: UserRole): Promise<UserProfile>;
  deleteById(id: string): Promise<void>;
}
